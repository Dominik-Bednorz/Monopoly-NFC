//NFC indicator
function check_NFC_support() {
    if ("NDEFReader" in window) {
        paint_NFC_indicator("nfc_supported");
    }
    else {
        paint_NFC_indicator("nfc_not_supported");
    }
}
check_NFC_support();

document.addEventListener("nfc-scan", (event) => {
    const { emuliert } = event.detail || {};
    if (emuliert) {
        paint_NFC_indicator("nfc_emulated");
    }
    else {
        paint_NFC_indicator("nfc_scan");
    }
});

function paint_NFC_indicator(status) {
    debug("NFC status: " + status);
    switch (status) {
        case "nfc_not_supported":
            document.documentElement.style.setProperty("--nfc-color", "#B91C1C");
            document.getElementById("nfc-text").innerText = "Kein NFC";
            break;
        case "nfc_supported":
            document.documentElement.style.setProperty("--nfc-color", "#94A3B8");
            break;
        case "nfc_emulated":
            document.documentElement.style.setProperty("--nfc-color", "#D946EF");
            document.getElementById("nfc-text").innerText = "Inject…";
            break;
        case "nfc_scan":
            document.documentElement.style.setProperty("--nfc-color", "#3B82F6");
            document.getElementById("nfc-text").innerText = "Scan…";
            break;
    }
}