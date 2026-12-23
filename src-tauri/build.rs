fn main() {
    // Match scripts/repository.cjs; the source list is tracked, never supplied by the UI.
    println!("cargo:rerun-if-changed=../config/repositories.txt");
    println!("cargo:rerun-if-env-changed=GITHUB_REPOSITORY");
    let mut repositories = include_str!("../config/repositories.txt").lines();
    let canonical = repositories.next().expect("Missing canonical repository");
    let transition = repositories.next().expect("Missing transition repository");
    let repository = match std::env::var("GITHUB_REPOSITORY") {
        Ok(value) if value.eq_ignore_ascii_case(transition) => transition,
        _ => canonical,
    };
    println!("cargo:rustc-env=RAVEL_REPOSITORY={repository}");
    println!("cargo:rerun-if-changed=icons/icon.ico");
    tauri_build::try_build(tauri_build::Attributes::new().windows_attributes(tauri_build::WindowsAttributes::new().window_icon_path("icons/icon.ico"))).expect("Tauri build failed");
}
