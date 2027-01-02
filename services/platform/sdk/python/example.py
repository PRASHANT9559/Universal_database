import os
from universal_db import ApiError, UniversalClient

db = UniversalClient(os.environ["UD_BASE"])
db.login(os.environ["UD_EMAIL"], os.environ["UD_PASSWORD"])
try:
    print("Items:", len(db.list("items")))
    try:
        row = db.insert("items", {"name": "Python sample"})
        print("Inserted:", db.get("items", row["id"])["id"])
        db.delete("items", row["id"])
    except ApiError as error:
        if error.status != 403:
            raise
        print("Reader account, write denied")
finally:
    db.logout()
