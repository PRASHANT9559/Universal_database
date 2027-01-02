"""Optional browser smoke test. Uses an isolated operator key and disposable databases."""
import json
import os
import subprocess
import tempfile
import time
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import sync_playwright


def check_console():
    with tempfile.TemporaryDirectory() as root:
        env = dict(os.environ, UD_DATA=root, UD_POLICY_DIR=str(Path(root) / "policy"), UD_HOST="127.0.0.1")
        process = subprocess.Popen(["node", "server.js"], cwd=Path(__file__).resolve().parents[1], env=env)
        try:
            url = "http://127.0.0.1:4226"
            for _ in range(60):
                if process.poll() is not None:
                    raise RuntimeError("Platform failed to start")
                try:
                    with urlopen(url + "/health", timeout=1) as response:
                        if response.status == 200 and (Path(root) / "admin-key").exists():
                            break
                except OSError:
                    pass
                time.sleep(0.1)
            else:
                raise RuntimeError("Platform did not become ready")
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
                page = browser.new_page()
                page.set_default_timeout(7000)
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(url)
                page.fill("#project", "store")
                page.fill("#credential", (Path(root) / "admin-key").read_text().strip())
                page.click("#create")
                page.wait_for_selector("#workspace:visible")
                page.click('[data-view="drivers"]')
                page.fill("#filter", "sqlite")
                page.click('[role="switch"][aria-checked="false"]')
                page.wait_for_selector('[role="switch"][aria-checked="true"]')
                page.click('[data-view="users"]')
                page.fill("#email", "demo@example.org")
                page.click("#invite button")
                page.wait_for_selector("#secret:visible")
                page.wait_for_selector("#people .row")
                assert "demo@example.org" in page.inner_text("#people")
                page.click('[data-view="keys"]')
                page.fill("#label", "read only")
                page.click("#issue button")
                page.wait_for_selector("#issued .row")
                assert page.inner_text("#value").startswith("ud_")
                page.click('[data-view="tables"]')
                page.on("dialog", lambda dialog: dialog.accept())
                draft = {"version": 1, "dialect": "sqlite", "tables": [{"name": "items", "columns": [
                    {"name": "id", "type": "integer", "primaryKey": True, "unique": False, "nullable": False}
                ]}]}
                page.set_input_files("#schema", {"name": "items.json", "mimeType": "application/json",
                                                 "buffer": json.dumps(draft).encode()})
                page.click("#publish button")
                page.wait_for_selector("#published .row")
                page.click('[data-view="tester"]')
                page.fill("#endpoint", "/tables")
                page.fill("#headers", '{"X-Example":"private-value"}')
                page.click("#request button")
                page.wait_for_selector("#history li")
                assert "HTTP 200" in page.inner_text("#status") and "ms" in page.inner_text("#status")
                assert "items" in page.inner_text("#result")
                assert "private-value" not in page.inner_text("#history")
                assert not page.input_value("#headers")
                page.select_option("#method", "POST")
                page.fill("#endpoint","/graphql")
                page.fill("#payload",json.dumps({"query": "{list_items{id}}"}))
                page.click("#request button")
                page.locator("#result").filter(has_text="list_items").wait_for()
                assert "POST" in page.inner_text("#history")
                for width in (390, 1280):
                    page.set_viewport_size({"width": width, "height": 800})
                    assert page.evaluate("document.body.scrollWidth <= innerWidth")
                page.click("#studioTab")
                page.fill("#description","Shop with orders")
                page.click("#planForm button")
                page.wait_for_selector("#proposal:visible")
                assert "customers" in page.input_value("#proposal")
                page.click("#buildForm button")
                page.locator("#studioResult").filter(has_text="/views/customers").wait_for()
                page.select_option("#sourceTable","customers")
                page.fill("#route","directory")
                page.click("#viewForm button:first-of-type")
                assert page.input_value("#endpoint")=="/studio/view"
                page.click("#request button")
                page.locator("#result").filter(has_text="preview").wait_for()
                page.click("#studioTab")
                assert page.input_value("#route")=="directory"
                page.click("#advisor button:first-of-type")
                page.locator("#studioResult").filter(has_text="statistics").wait_for()
                for width in (390,1280):
                    page.set_viewport_size({"width":width,"height":800})
                    assert page.evaluate("document.body.scrollWidth <= innerWidth")
                page.click("#opsTab")
                page.locator("#metrics").filter(has_text="diskBytes").wait_for()
                page.click("#snapshot")
                page.locator("#copies").filter(has_text="time").wait_for()
                page.click("#drill")
                page.locator("#copies").filter(has_text="durationMs").wait_for()
                page.check("#blockKeys")
                page.click("#rulesForm button:first-of-type")
                page.locator("#effective").filter(has_text="API keys blocked").wait_for()
                with page.expect_download() as audit:
                    page.click("#exportAudit")
                assert audit.value.suggested_filename.endswith("-audit.json")
                for width in (390,1280):
                    page.set_viewport_size({"width":width,"height":800})
                    assert page.evaluate("document.body.scrollWidth <= innerWidth")
                page.fill("#project","second")
                page.fill("#credential",(Path(root) / "admin-key").read_text().strip())
                page.click("#create")
                page.locator("#scope").filter(has_text="second/development").wait_for()
                assert "demo@example.org" not in page.inner_text("#people")
                assert not page.text_content("#history")
                page.click('[data-view="tester"]')
                page.fill("#bearer","temporary-token")
                page.fill("#payload","sensitive")
                page.select_option("#projects","store/development")
                page.locator("#scope").filter(has_text="store/development").wait_for()
                assert "demo@example.org" in page.inner_text("#people")
                assert not page.input_value("#bearer") and not page.input_value("#payload")
                assert not page.text_content("#result")
                page.click("#lock")
                page.wait_for_selector("#workspace", state="hidden")
                assert not errors, errors
                browser.close()
        finally:
            process.terminate()
            process.wait(timeout=5)


if __name__ == "__main__":
    check_console()
