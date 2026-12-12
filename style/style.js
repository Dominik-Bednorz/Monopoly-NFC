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
});

function paint_NFC_indicator(status) {
    switch (status) {
        case "nfc_not_supported":
            document.documentElement.style.setProperty("--nfc-color", "#B91C1C");
            document.getElementById("nfc-text").innerText = "Kein NFC";
            break;
        case "nfc_supported":
            document.documentElement.style.setProperty("--nfc-color", "#94A3B8");
            break;
    }
}