const startgame = document.getElementById("playbutton"); //festlegung des Spielstart buttons
document.getElementById("playbutton_console").addEventListener("click", () => {
    startgame.click();
    document.getElementById("debug").classList.remove("invisible");
});

let ndef; //NFC Reader initialisieren
if ("NDEFReader" in window) {
    ndef = new NDEFReader();
    debug("NFC wird unterstützt - NEDFR Reader initialisiert");
}
else {
    debug("NFC wird nicht untersützt - dev tools werden eingelesen");
    document.body.appendChild(document.createElement("script")).src = "js/dev.js";
} //Element das NFC ließt, nur wenn der Browser NFC unterstützt, ansonsten dev tools

startgame.addEventListener("click", async () => {
    document.getElementById("startgamescreen").classList.add("invisible");
    document.getElementById("main").classList.remove("invisible");

    await ndef.scan();

    ndef.onreading = ({ message }) => {
        const Event_nfc_scan = new CustomEvent("nfc-scan", { emuliert : false });
        document.dispatchEvent(Event_nfc_scan);

        const record = message.records[0];
        nfcID = Number(new TextDecoder().decode(record.data));
        NFC_input(nfcID, "NDEFReader");
    }
});