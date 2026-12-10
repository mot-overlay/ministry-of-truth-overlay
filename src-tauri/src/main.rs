// Empêche l'ouverture d'une console supplémentaire en release sous Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    mot_overlay_lib::run()
}
