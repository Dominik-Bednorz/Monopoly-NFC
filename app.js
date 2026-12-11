let data;
let freie_Felder = 0;
async function init() {
    const response = await fetch("Datenbank.json");
    data = await response.json();
    debug("Datenbank geladen");

    freie_Felder = Object.entries(data)
        .filter(([_k, v]) => v && v.typ === "Feld")
        .length;
}

init();

const startgame = document.getElementById("playbutton"); //festlegung des Spielstart buttons
document.getElementById("playbutton_console").addEventListener("click", () => {
    startgame.click();
    document.getElementById("debug").classList.remove("invisible");
});

let gameMode = "waiting_for_players";
let ndef; //NFC Reader initialisieren

if ("NDEFReader" in window) {
    ndef = new NDEFReader();
    debug("NFC wird unterstützt - NEDFR Reader initialisiert");
}
else {
    debug("NFC wird nicht untersützt - dev tools werden eingelesen");
    document.body.appendChild(document.createElement("script")).src = "dev.js";
} //Element das NFC ließt, nur wenn der Browser NFC unterstützt, ansonsten dev tools

let nfcID = ""; //Varibale für das Auslesen der Tags

document.getElementById("main").classList.add("invisible");//nur der Button ist sichtbar

const Spezialkarten_AutoPOPUP = document.createElement("div");
function Spezialkarten_AutoPOPUP_handler() {
    if (beigetreteneSpieler.has(4)) {
        const player = gameState.get(4);
        player.geld += 50;
        playSound("bonus");
        debug("Autobonus");
        refresh_main();
    }
};

startgame.addEventListener("click", async () => {
    document.getElementById("startgamescreen").classList.add("invisible");
    document.getElementById("main").classList.remove("invisible");

    await ndef.scan();

    ndef.onreading = ({ message }) => {
        const Event_nfc_scan = new CustomEvent("nfc-scan", { emuliert : false });
        document.dispatchEvent(Event_nfc_scan);

        const record = message.records[0];
        nfcID = Number(new TextDecoder().decode(record.data));

        debug(nfcID);
        debug("typ:" + data[nfcID]?.typ)

        const typ = data[nfcID]?.typ;

        if (typ === "Spieler") {
            playSound(data[nfcID]?.name)
        };

        switch (gameMode) {

            case "waiting_for_players":
                if (typ === "Spieler") {
                    debug(invite_Players(nfcID));
                }
                else {
                    debug("Nur Spieler können beitreten");
                    playSound("error");
                }
                break;

            case "waiting_for_next_action":
                if (typ === "Spieler" && !beigetreteneSpieler.has(nfcID)) {
                    playSound("error");
                }
                if (typ === "Feld") {
                    playSound("scan");
                    feldINFO(nfcID);
                    debug("Feld ist: " + nfcID);
                }
                if (typ === "Ereigniskarte") {
                    playSound("scan");
                    EreigniskarteINFO(nfcID);
                    debug("Ereigniskarte ist: " + nfcID);
                }
                if (typ === "Spezialkarte_Auto") {
                    if (beigetreteneSpieler.has(4)) {
                        playSound("coin_auto");
                        document.getElementById("main").appendChild(Spezialkarten_AutoPOPUP);
                        Spezialkarten_AutoPOPUP.innerHTML = `
                        <h2>Hast du 6 gewürfelt?</h2>
                        <button onclick="Spezialkarten_AutoPOPUP.remove(); Spezialkarten_AutoPOPUP_handler(); gameMode = 'waiting_for_next_action';">Bestätigen</button>
                        <button onclick="Spezialkarten_AutoPOPUP.remove();">Abbrechen</button>`;
                    }
                    else {
                        debug("Spezialkarte_Auto ist nicht verfügbar, da Spieler 4 nicht beigetreten ist.");
                        playSound("error");
                    };
                }

                break;

            case "waiting_for_payment":
                if (typ === "Spieler") {
                    feldINFO_popup_ausblenden();
                    pay(nfcID);
                }
                break;
            case "waiting_for_Ereignis_interaction":
                if (typ === "Spieler") {
                    debug("Ereigniskarte wird ausgeführt: " + nfcID);
                    EreigniskarteINFO_popup_ausblenden();
                    gameMode = "waiting_for_next_action";
                    Ereignis_ausführen(nfcID);
                }
                break;
            case "buttonMode":
                if (typ === "Spieler") {
                    debug("Buttonaktion: Spieler gescannt " + nfcID);
                    if (idTransmitter) {
                        idTransmitter(nfcID);
                        idTransmitter = null;
                    }
                }
                else {
                    debug("Buttonaktion: Keine Spielerkarte gescannt;" + "NfcID:" + nfcID);
                    if (idTransmitter) {
                        idTransmitter(nfcID);
                        idTransmitter = null;
                    }
                }
                break;
            case "NFC_gespert":
                debug("NFC ist gespert");
                break;
        };
    };
});

const beigetreteneSpieler = new Set();
const lobbyFertig = document.createElement("button");
lobbyFertig.id = "lobbyFertig_button";

function invite_Players(id) {

    if (beigetreteneSpieler.has(id)) {
        return data[id]?.name + " ist bereits beigetreten";
    }

    beigetreteneSpieler.add(id);

    document.getElementById(id)?.classList.remove("blinken");

    if (beigetreteneSpieler.size === 2) {
        lobbyFertig.textContent = "Alle Spieler da, starten";
        document.getElementById("main").appendChild(lobbyFertig);
    }

    return data[id]?.name + " ist beigetreten";
};

const gameState = new Map();
const bankdiv = document.createElement("div");
let bankdiv_text = "";

lobbyFertig.addEventListener("click", () => {
    debug("Spiel gestartet mit " + beigetreteneSpieler.size + " Spielern");
    lobbyFertig.classList.add("invisible");
    document.getElementById("lobby").classList.add("invisible");
    gameMode = "waiting_for_next_action";

    for (const id of beigetreteneSpieler) {
        gameState.set(id, {
            name: data[id].name,
            geld: 1500,
            grundstuecke: [],
            colorIDs: []
        })
    };

    refresh_main();
    document.getElementById("main").appendChild(bankdiv);
    document.getElementById("player-buttons").classList.remove("invisible");
});

let aktuelle_id;

function feldINFO(id) {
    document.getElementById("feldINFO-popup").classList.remove("invisible");

    document.getElementById("feldINFO-popup-title").innerText = data[id]?.name;
    document.getElementById("feldINFO-popup-preis").innerText = data[id]?.preis;
    aktuelle_id = id;
    gameMode = "waiting_for_payment";

};
function feldINFO_ausblenden() {
    feldINFO_popup_ausblenden();
    gameMode = "waiting_for_next_action";
};
function feldINFO_popup_ausblenden() {
    document.getElementById("feldINFO-popup").classList.add("invisible");
};

debug("Freie Felder: " + freie_Felder);

function pay(playerId) {
    gameMode = "waiting_for_next_action";

    const player = gameState.get(playerId);
    const field = data[aktuelle_id];
    const ownerId = getBesitzer(aktuelle_id);

    if (!player || !field) return;

    // 🟢 FREI → kaufen
    if (!player.geld >= Number(field.preis)) {
        debug(player.name + " hat nicht genug Geld für " + field.name);
        return;
    }

    if (ownerId === null) {
        const otherFieldsSameColor = Object.entries(data)
            .filter(([key, value]) => value.colorID === field.colorID && Number(key) !== aktuelle_id)
            .map(([key]) => Number(key));
        const otherFieldsUnowned = otherFieldsSameColor.every(id => getBesitzer(id) === null);

        if (player.name === "Hund" && !player.colorIDs.includes(field.colorID) && otherFieldsUnowned) {
            player.geld += 50;
            playSound("bonus");
        };

        player.geld -= Number(field.preis);
        player.grundstuecke.push(aktuelle_id);
        player.colorIDs.push(field.colorID);
        freie_Felder -= 1;

        playSound("buy");
        debug(player.name + " hat gekauft: " + field.name);
        refresh_main();
        return;
    }

    // 🔴 BESITZT EIN ANDERER → Miete
    if (ownerId !== playerId) {
        const anzahl_an_Felder_mit_der_Farbe = gameState.get(ownerId).colorIDs.filter(id => id === field.colorID).length;
        let mietpreis;

        if (anzahl_an_Felder_mit_der_Farbe >= 2) {
            mietpreis = Number(field.preis);
        }
        else if (field === 19 || field === 20) {
            mietpreis = Number(field.preis_mit_nur_einer_Farbe);
        }
        else {
            mietpreis = Number(field.preis) / 2;
        };

        player.geld -= mietpreis;
        playSound("cash_in");
        gameState.get(ownerId).geld += mietpreis;

        debug(player.name + " zahlt Miete an " + gameState.get(ownerId).name);
        refresh_main();
        return;
    }

    // 🟡 EIGENES FELD
    debug("Eigenes Feld");
    playSound("error");
};

function getBesitzer(feldId) {
    for (const spielerId of beigetreteneSpieler) {
        const spieler = gameState.get(spielerId);

        if (spieler?.grundstuecke?.includes(feldId)) {
            return spielerId;
        }
    }

    return null;
};

function EreigniskarteINFO(id) {
    document.getElementById("EreigniskarteINFO-popup").classList.remove("invisible");

    document.getElementById("EreigniskarteINFO-popup-title").innerText = data[id]?.titel;
    document.getElementById("EreigniskarteINFO-popup-beschreibung").innerText = data[id]?.beschreibung;
    aktuelle_id = id;
    gameMode = "waiting_for_Ereignis_interaction"
};

function EreigniskarteINFO_ausblenden() {
    EreigniskarteINFO_popup_ausblenden();
    gameMode = "waiting_for_next_action";
};
function EreigniskarteINFO_popup_ausblenden() {
    document.getElementById("EreigniskarteINFO-popup").classList.add("invisible");
};

const QuestionPOPUP_welcher_player = document.createElement("div");
function Ereignis_ausführen(id) {
    const player = gameState.get(id);
    const ereignis = data[aktuelle_id];
    const alleSpieler_außer_der_der_dran_ist = Array.from(beigetreteneSpieler).filter(id => gameState.get(id).name !== player.name);

    if (!player) return;

    if (player.name === "Safe") {
        player.geld += 50;
        playSound("bonus");
    }

    switch (ereignis.TypEreignis) {
        case "Geldtransfer":
            player.geld += Number(ereignis["backend-action"]);
            debug(player.name + " hat " + ereignis["backend-action"] + "€ erhalten.");
            refresh_main();

            break;

        case "SpielfeldONLY":

            break;

        case "Erweiterte Logik":
            if (aktuelle_id === 40 || aktuelle_id === 31) {
                player.geld += 50;

                document.getElementById("main").appendChild(QuestionPOPUP_welcher_player);
                QuestionPOPUP_welcher_player.innerHTML = `
                    <h2>Welchen Spieler willst du noch wählen?</h2>
                    <p>${alleSpieler_außer_der_der_dran_ist.map(id => `<button onclick="handlePlayerSelection_Ereigniskarte(${id})">${gameState.get(id).name}</button>`).join("")}</p>`;
                refresh_main();
            }

            if (aktuelle_id === 29) {
                const Anzahl_grundstuecke_von_player = player.grundstuecke.length;

                player.geld -= Anzahl_grundstuecke_von_player * 30;
                refresh_main();
            }

            if (aktuelle_id === 32) {
                for (const id of alleSpieler_außer_der_der_dran_ist) {
                    const otherPlayer = gameState.get(id);
                    otherPlayer.geld -= 10;
                    player.geld += 10;
                    refresh_main();
                }

            }

            if (aktuelle_id === 37) {
                for (const id of alleSpieler_außer_der_der_dran_ist) {
                    const otherPlayer = gameState.get(id);
                    otherPlayer.geld += 50;
                    player.geld -= 50;
                    refresh_main();
                }
            }
            break;
    }

};

function handlePlayerSelection_Ereigniskarte(selectedPlayerId) {
    const selectedPlayer = gameState.get(selectedPlayerId);
    selectedPlayer.geld += 50;
    refresh_main();
    QuestionPOPUP_welcher_player.remove();
};

async function refresh_main() {
    if (freie_Felder === 0 || beigetreteneSpieler.size === 1) {
        refresh_main_win();
        return;
    };

    bankdiv_text = "";

    for (const id of beigetreteneSpieler) {
        bankdiv_text += `${gameState.get(id).name}: ${gameState.get(id).geld}€\n`;

        if (gameState.get(id).geld < 0) {
            debug(gameState.get(id).name + " ist pleite!");
            await broke(id);
            return;
        };
    };

    bankdiv.innerText = bankdiv_text;
};

async function broke(brokeguyID, force_Aufgeben = false) {
    gameMode = "buttonMode";

    let schon_gezahlt = 0;

    if (getGesamtVermoegen(brokeguyID, true) >= Math.abs(gameState.get(brokeguyID).geld) && !force_Aufgeben) {
        // Spieler hat genug Grundstücksgeld, um seine Schulden zu begleichen
        debug(gameState.get(brokeguyID).name + " hat genug Grundstücksgeld (" + getGesamtVermoegen(brokeguyID, true) + "€), um seine Schulden zu begleichen. (" + Math.abs(gameState.get(brokeguyID).geld) + "€)");
        playSound("broke");

        document.getElementById("broke-popup-titel").innerText = gameState.get(brokeguyID).name + " ist pleite!";
        document.getElementById("broke-popup-counter").innerText = schon_gezahlt + "€ von " + Math.abs(gameState.get(brokeguyID).geld) + "€ bezahlt";
        document.getElementById("broke-popup").classList.remove("invisible");

        while (schon_gezahlt < Math.abs(gameState.get(brokeguyID).geld)) {
            const feldId = await getPlayer_or_Field();
            const feld = data[feldId];
            const brokeguy = gameState.get(brokeguyID);
            const index = gameState.get(brokeguyID).grundstuecke.indexOf(feldId);

            if (!gameState.get(brokeguyID).grundstuecke.includes(feldId)) {
                debug("Feld nicht im Besitz")
                continue;
            }

            debug(gameState.get(brokeguyID).name + " hat " + feld.name + " verkauft für " + feld.preis + "€");

            if (index !== -1) {
                brokeguy.colorIDs.splice(index, 1);
            }
            brokeguy.grundstuecke = brokeguy.grundstuecke.filter(id => id !== feldId);
            schon_gezahlt += Number(feld.preis);

            document.getElementById("broke-popup-counter").innerText = schon_gezahlt + "€ von " + Math.abs(gameState.get(brokeguyID).geld) + "€ bezahlt";
        };

        debug(gameState.get(brokeguyID).name + " hat seine Schulden beglichen.; und hat zuviel bezahlt: " + (schon_gezahlt - Math.abs(gameState.get(brokeguyID).geld)) + "€");
        gameState.get(brokeguyID).geld += schon_gezahlt;
    }

    else {
        // Spieler hat nicht genug Grundstücksgeld, um seine Schulden zu begleichen
        debug(gameState.get(brokeguyID).name + " hat nicht genug Grundstücksgeld (" + getGesamtVermoegen(brokeguyID, true) + "€), um seine Schulden zu begleichen oder hat augegeben. (" + Math.abs(gameState.get(brokeguyID).geld) + "€)");
        debug(gameState.get(brokeguyID)?.name + " wurde aus dem Spiel entfernt.");
        beigetreteneSpieler.delete(brokeguyID);
        gameState.delete(brokeguyID);
        if (!(beigetreteneSpieler.size === 1)) {
            playSound("skill_issue");
        }
    }

    brokePOPUP_ausblenden();
    refresh_main();
};
function brokePOPUP_ausblenden() {
    document.getElementById("broke-popup").classList.add("invisible");
    gameMode = "waiting_for_next_action";
};


function refresh_main_win() {
    playSound("win");
    bankdiv_text = "";

    for (const id of beigetreteneSpieler) {
        bankdiv_text += `${gameState.get(id).name}: ${getGesamtVermoegen(id)}€\n`;
    };

    bankdiv.innerText = bankdiv_text;
};
function getGesamtVermoegen(id, felder_only = false) {
    const spieler = gameState.get(id);

    let vermoegen = 0;


    for (const feldId of spieler.grundstuecke) {
        const feld = data[feldId];

        if (feld) {
            vermoegen += Number(feld.preis);
        }
    }

    if (felder_only) { // felder_only ist für broke nötig. (hast du genug Grundstücksgeld)
        return vermoegen;
    }

    vermoegen += Number(spieler.geld);

    return vermoegen;
};

//Buttons

let idTransmitter = null;

function getPlayer_or_Field() {
    gameMode = "buttonMode";
    return new Promise((resolve) => {
        idTransmitter = resolve;
    });
};

async function LOS_button() {
    if (gameMode === "buttonMode") {
        return
    };

    gameMode = "buttonMode";
    document.getElementById("LOS-popup").classList.remove("invisible");
    debug("Spieler scannen...");
    const playerId = await getPlayer_or_Field();
    const player = gameState.get(playerId);

    if (!player || data[playerId]?.typ !== "Spieler") {
        debug("Ungültiger Spieler oder kein Spieler gefunden.");
        playSound("error");
        LOSPOPUP_ausblenden();
        return;
    }

    player.geld += 200;
    debug(player.name + " erhält 200€ für LOS.");
    LOSPOPUP_ausblenden();
    refresh_main();
};
function LOSPOPUP_ausblenden() {
    document.getElementById("LOS-popup").classList.add("invisible");
    gameMode = "waiting_for_next_action";
};

async function Gefängnis_button() {
    if (gameMode === "buttonMode") {
        return
    };

    gameMode = "buttonMode";
    document.getElementById("Gefängnis-popup").classList.remove("invisible");
    debug("Spieler scannen...");
    const playerId = await getPlayer_or_Field();
    const player = gameState.get(playerId);

    debug("die Player ID ist:" + playerId)

    if (!player || data[playerId]?.typ !== "Spieler") {
        debug("Ungültiger Spieler oder kein Spieler gefunden.");
        playSound("error");
        GefängnisPOPUP_ausblenden();
        return;
    }

    player.geld -= 100;
    debug(player.name + " bezahlt 100€ für Gefängnis.");
    GefängnisPOPUP_ausblenden();
    refresh_main();
};
function GefängnisPOPUP_ausblenden() {
    document.getElementById("Gefängnis-popup").classList.add("invisible");
    gameMode = "waiting_for_next_action";
};

async function Fliegen_button() {
    if (gameMode === "buttonMode") {
        return
    };

    gameMode = "buttonMode";
    debug("Spieler scannen...");
    document.getElementById("Fliegen-popup").classList.remove("invisible");
    const playerId = await getPlayer_or_Field();
    const player = gameState.get(playerId);

    if (!player || data[playerId]?.typ !== "Spieler") {
        debug("Ungültiger Spieler oder kein Spieler gefunden.");
        playSound("error");
        FliegenPOPUP_ausblenden();
        return;
    }

    if (player.name === "Flugzeug") {
        playSound("bonus");
        debug(player.name + " Fliegt gratis.");
    }
    else {
        player.geld -= 100;
        debug(player.name + " bezahlt 100€ für Gefängnis.");
    };

    playSound("fliegen");

    FliegenPOPUP_ausblenden();
    refresh_main();
};
function FliegenPOPUP_ausblenden() {
    document.getElementById("Fliegen-popup").classList.add("invisible");
    gameMode = "waiting_for_next_action";
};

async function Auktion_button() {
    if (gameMode === "buttonMode") {
        return
    };

    gameMode = "buttonMode";
    debug("scanne Feld für Aktion...");
    document.getElementById("Auktion-popup").classList.remove("invisible");

    const fieldId = await getPlayer_or_Field();
    const owner = getBesitzer(fieldId);
    debug("owner:::" + owner)
    const field = data[fieldId];

    if (owner !== null || data[fieldId]?.typ !== "Feld") {
        debug("Ungültiges Feld, kein Feld gefunden oder Feld bereits in Besitzt.");
        playSound("error");
        AuktionPOPUP_abbrechen();
        return;
    };

    document.getElementById("Auktion-titel").innerText = field.name;
    document.getElementById("Auktion-text").innerText = "Normalpreis:" + field.preis;
    document.getElementById("Auktion-popup-button-starten").disabled = false;

    document.getElementById("Auktion-popup-button-starten").addEventListener("click", () => {
        AuktionPOPUP_ausblenden();
        Auktion_starten(fieldId, field); //muss unten sein wegen gameMode NFC Sperre

    },
        { once: true }
    );

};
function AuktionPOPUP_ausblenden() {
    document.getElementById("Auktion-popup").classList.add("invisible");
    document.getElementById("Auktion-titel").innerText = "Warte auf Feld...";
    document.getElementById("Auktion-text").innerText = "Scanne ein Feld ein um die Aktion zu starten";
    document.getElementById("Auktion-popup-button-starten").disabled = true;
};
function AuktionPOPUP_abbrechen() {
    AuktionPOPUP_ausblenden();
    gameMode = "waiting_for_next_action";
};

let preis_bei_Auktion = 0;
let auktionInterval;
let auktionTimer = 5;

function Auktion_starten(fieldId, field) {

    gameMode = "buttonMode"

    document.getElementById("Auktionzähler-popup").classList.remove("invisible");
    document.getElementById("Auktionzähler-titel").innerText = "Auktion läuft für " + field.name;
    document.getElementById("Auktionzähler-URSPRUNGpreis").innerText = "Urspunglicher Preis: " + field.preis;
    document.getElementById("Auktionzähler-preis").innerText = "Akutelleer Preis: " + preis_bei_Auktion + "€";
    document.getElementById("Auktionzähler-timer").innerText = "Noch " + auktionTimer + " Sekunden übrig"

    auktionInterval = setInterval(() => {
        auktionTimer -= 1;

        document.getElementById("Auktionzähler-timer").innerText = "Noch " + auktionTimer + " Sekunden übrig";

        if (auktionTimer <= 0) {

            clearInterval(auktionInterval);

            debug("Auktion beendet! für " + preis_bei_Auktion + " €");
            Auktion_beendet(fieldId, field, preis_bei_Auktion)
        }

    }, 1000);

};

function höher_bieten(zahl) {
    auktionTimer = 5;
    preis_bei_Auktion += zahl;
    document.getElementById("Auktionzähler-preis").innerText = preis_bei_Auktion + "€";
    document.getElementById("Auktionzähler-timer").innerText = "Noch " + auktionTimer + " Sekunden übrig";
};

async function Auktion_beendet(fieldId, field, preis_bei_Auktion) {
    Auktion_starten_AUSBLENDEN();
    gameMode = "buttonMode"

    document.getElementById("Auktion-beendet-popup").classList.remove("invisible");

    document.getElementById("Auktion-beendet-titel").innerText = field.name + " wird für " + preis_bei_Auktion + " € verkauft";

    debug("VOR GET PLAYER");
    const höchstbidenderId = await getPlayer_or_Field();
    debug("playergotten:" + höchstbidenderId);
    const player = gameState.get(höchstbidenderId);

    player.geld -= preis_bei_Auktion;
    player.grundstuecke.push(fieldId);
    player.colorIDs.push(field.colorID);
    freie_Felder -= 1;

    playSound("buy");
    debug(player.name + " hat bei einer Auktion " + field.name + " für " + preis_bei_Auktion + " € gekauft");
    gameMode = "waiting_for_next_action";
    refresh_main();

    document.getElementById("Auktion-beendet-popup").classList.add("invisible");
};

function Auktion_starten_AUSBLENDEN() {
    document.getElementById("Auktionzähler-popup").classList.add("invisible");

    auktionTimer = 5;
    preis_bei_Auktion = 0;
    clearInterval(auktionInterval);

};
function Auktion_starten_abbrechen() {
    Auktion_starten_AUSBLENDEN();
    gameMode = "waiting_for_next_action";
};

async function Tausch_button() {
    if (gameMode === "buttonMode") {
        return
    };

    gameMode = "buttonMode";
    document.getElementById("Tauschen-popup").classList.remove("invisible");
    debug("Felder Scannen...")

    const feld1Id = await getPlayer_or_Field();
    const feld1 = data[feld1Id];
    const feld1_ownerId = getBesitzer(feld1Id);
    const feld1_owner = gameState.get(feld1_ownerId);

    debug("OWNER1: [" + feld1_owner + "]");
    debug("TYP1: [" + feld1?.typ + "]");

    if (feld1_ownerId === null || feld1.typ !== "Feld") {
        debug("Ungültiges Feld1 oder Feld1 noch nicht im Besitz. " + "Error: " + feld1.name)
        playSound("error");
        Tausch_button_ausblenden();
        return;
    };

    document.getElementById("Tauschen-popup-text1").innerText = feld1.name;


    const feld2Id = await getPlayer_or_Field();
    const feld2 = data[feld2Id];
    const feld2_ownerId = getBesitzer(feld2Id);
    const feld2_owner = gameState.get(feld2_ownerId);

    if (feld2_ownerId === null || feld2.typ !== "Feld") {
        debug("Ungültiges Feld2 oder Feld2 noch nicht im Besitz. " + "Error: " + feld2.name)
        playSound("error");
        Tausch_button_ausblenden();
        return;
    };

    if (feld1_ownerId === feld2_ownerId) {
        debug("Mann kann nicht mit sich selber tauschen");
        playSound("error");
        Tausch_button_ausblenden();
        return;
    };

    document.getElementById("Tauschen-popup-text2").innerText = feld2.name;
    document.getElementById("Tauschen-popup-titel").innerText = "Bereit zum Tausch";
    document.getElementById("Tauschen-popup-button-confirm").disabled = false;

    document.getElementById("Tauschen-popup-button-confirm").onclick = () => {
        Tausch_button_ausblenden();

        const index1 = feld1_owner.grundstuecke.indexOf(feld1Id);
        const index2 = feld2_owner.grundstuecke.indexOf(feld2Id);

        // Alte ColorIDs entfernen
        if (index1 !== -1) {
            feld1_owner.colorIDs.splice(index1, 1);
        }

        if (index2 !== -1) {
            feld2_owner.colorIDs.splice(index2, 1);
        }

        // Grundstücke tauschen
        feld1_owner.grundstuecke = feld1_owner.grundstuecke.filter(id => id !== feld1Id);

        feld2_owner.grundstuecke = feld2_owner.grundstuecke.filter(id => id !== feld2Id);

        feld1_owner.grundstuecke.push(feld2Id);
        feld2_owner.grundstuecke.push(feld1Id);

        // Neue ColorIDs hinzufügen
        feld1_owner.colorIDs.push(feld2.colorID);
        feld2_owner.colorIDs.push(feld1.colorID);
    };


};

function Tausch_button_ausblenden() {
    document.getElementById("Tauschen-popup-titel").innerText = "Scanne beide Felder nacheinander ein...";
    document.getElementById("Tauschen-popup-text1").innerText = "Warte auf Feld 1...";
    document.getElementById("Tauschen-popup-text2").innerText = "Warte auf Feld 2...";
    document.getElementById("Tauschen-popup-button-confirm").disabled = true;

    document.getElementById("Tauschen-popup").classList.add("invisible");
    gameMode = "waiting_for_next_action";
};

//Sounds
const sounds = {
    Hund: new Audio("./sounds/hund.mp3"),
    Auto: new Audio("./sounds/auto.mp3"),
    Safe: new Audio("./sounds/safe.mp3"),
    Flugzeug: new Audio("./sounds/flugzeug.wav"),

    error: new Audio("./sounds/error.mp3"),
    buy: new Audio("./sounds/buy.mp3"),
    bonus: new Audio("./sounds/bonus.mp3"),
    cash_in: new Audio("./sounds/cash-in.mp3"),
    win: new Audio("./sounds/win.mp3"),
    fliegen: new Audio("./sounds/fliegen.wav"),
    button_ui: new Audio("./sounds/button_ui.mp3"),
    broke: new Audio("./sounds/broke.mp3"),
    scan: new Audio("./sounds/scan.mp3"),
    coin_auto: new Audio("./sounds/coin_auto.mp3"),
    skill_issue: new Audio("./sounds/skill_issue.mp3")
};

function playSound(soundName) {
    const sound = sounds[soundName];

    if (sound) {
        debug("playing:" + soundName);
        sound.currentTime = 0;
        sound.play();
    } else {
        debug("Sound nicht gefunden:", soundName);
    }
};

document.addEventListener("click", (event) => {
    const button = event.target.closest("button");

    if (button && !button.classList.contains("silent")) {
        playSound("button_ui");
    }
});


function debug(msg) { //statt Console
    document.getElementById("debug").innerText += msg + "\n";
    console.log(msg);
};