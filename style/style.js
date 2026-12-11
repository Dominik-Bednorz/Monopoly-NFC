//NFC indicator
function check_NFC_support() {
    if ("NDEFReader" in window) {
        paint_NFC_indicator("nfc_ready");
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
    }
}