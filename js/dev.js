document.getElementById("playbutton_NFC_inject").addEventListener("click", function() {
    document.getElementById("NFC_inject").classList.remove("invisible");
    
    document.getElementById("startgamescreen").classList.add("invisible");
    document.getElementById("main").classList.remove("invisible");

    document.getElementById("nfc_submit").addEventListener("click", function() {
        handle_NFC_inject_input();
    });

    document.getElementById("nfc_id_input").addEventListener("keypress", function(event) {
        if (event.key === "Enter") {
            handle_NFC_inject_input();
        }
    });

});



function destroyMoney(money) {
    if (money === undefined) {
        money = Number(document.getElementById("nfc_id_input").value);
        document.getElementById("nfc_id_input").value = "";
    }

    for (let playerID of beigetreteneSpieler) {
        gameState.get(playerID).geld = money;
        debug(gameState.get(playerID).name + " hat jetzt " + gameState.get(playerID).geld + "€");
    }
    refresh_main();
};

function quick_100() {
    handle_NFC_inject_input(1);
    handle_NFC_inject_input(2);
    document.getElementById("lobbyFertig_button").click();
    destroyMoney(100);
    document.getElementById("quick_100").classList.add("invisible");
}