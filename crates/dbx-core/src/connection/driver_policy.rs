//! Admission control for new connections in a managed deployment.
//! The operator service atomically replaces a file on a read-only volume.
//! No cached decision, no automatic teardown of an existing pool or transaction.
use std::path::Path;

pub fn require_enabled(driver: &str) -> Result<(), String> {
    let path = std::env::var_os("DBX_DRIVER_POLICY_FILE");
    check(path.as_deref().map(Path::new), driver)
}

fn check(path: Option<&Path>, driver: &str) -> Result<(), String> {
    // Unmanaged desktop and legacy standalone installations retain their existing behavior.
    let Some(path) = path else { return Ok(()) };
    let policy = std::fs::read_to_string(path).map_err(|_| "Server driver policy is unavailable".to_owned())?;
    if !driver.is_empty() && policy.lines().any(|line| line == driver) {
        return Ok(());
    }
    Err(format!("Database driver {driver} is OFF. Ask the platform operator to enable it."))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn admission_reads_the_current_exact_driver_list_and_fails_closed() {
        let dir = std::env::temp_dir().join(format!("ud-driver-test-{}", std::process::id()));
        std::fs::create_dir(&dir).unwrap();
        let path = dir.join("enabled");
        assert!(check(None, "mysql").is_ok());
        assert!(check(Some(&path), "mysql").is_err());
        std::fs::write(&path, "\n").unwrap();
        assert!(check(Some(&path), "mysql").is_err());
        std::fs::write(&path, "mysql\noceanbase-oracle\n").unwrap();
        assert!(check(Some(&path), "mysql").is_ok());
        assert!(check(Some(&path), "oceanbase").is_err());
        assert!(check(Some(&path), "oceanbase-oracle").is_ok());
        std::fs::write(&path, "sqlite\n").unwrap();
        assert!(check(Some(&path), "mysql").is_err());
        std::fs::remove_file(path).unwrap();
        std::fs::remove_dir(dir).unwrap();
    }
}
