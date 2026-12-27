function check_localStorage (){
    if (localStorage.getItem("beigetreteneSpieler_storage")) {
    document.getElementById("recall_game_button").disabled = false;
    }
}

check_localStorage();

function save_to_localStorage() {
    localStorage.setItem("beigetreteneSpieler_storage", JSON.stringify(Array.from(beigetreteneSpieler)));
    localStorage.setItem("gameState", JSON.stringify(Array.from(gameState)));
}

function load_from_localStorage() {
    beigetreteneSpieler = new Set(JSON.parse(localStorage.getItem("beigetreteneSpieler_storage")));
    gameState = new Map(JSON.parse(localStorage.getItem("gameState")));
    refresh_main();
    document.getElementById("lobby").classList.add("invisible");
    document.getElementById("player-buttons").classList.remove("invisible");
    gameMode = "waiting_for_next_action";
}