function handle_NFC_inject_input(predefinedNFCID) {
        let nfcID = document.getElementById("nfc_id_input").value;
        if (nfcID === "") {
            debug("NFC ID ist leer, verwende predefinedNFCID: " + predefinedNFCID);
            nfcID = String(predefinedNFCID); // Replace with actual predefined NFC ID if available
        }

        const Event_nfc_scan = new CustomEvent("nfc-scan", { detail : {emuliert: true} });
        document.dispatchEvent(Event_nfc_scan);

        NFC_input(String(nfcID), "NFC_inject"); //NFC ID wird an die Funktion NFC_input übergeben, die das Spiel steuert

        document.getElementById("nfc_id_input").value = "";
    };