// データの読み込み
function loadData(key, defaultValue) {
    return JSON.parse(
        localStorage.getItem(key) ||
        JSON.stringify(defaultValue)
    );
}


// データの保存
function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}


// 固有IDの生成
function createId() {
    return crypto.randomUUID();
}


// 選手一覧
let players = loadData("tt_players", []);


// 技術一覧
let techniques = loadData("tt_techniques", [
    { id: "basic", name: "基礎打ち" },
    { id: "drive", name: "ドライブ" },
    { id: "push", name: "ツッツキ" }
]);


// 未送信の記録
let pendingRecords = loadData("tt_pending", []);


// 記録中のデータ
let currentRecord = loadData("tt_current", null);


// 画面切り替え
function showScreen(screenId) {
    document.querySelectorAll("section").forEach(section => {
        section.hidden = true;
    });

    document.getElementById(screenId).hidden = false;

    updateLists();
    updatePendingCount();
}


// 選手登録
function addPlayer() {
    const input = document.getElementById("newPlayer");
    const name = input.value.trim();

    if (!name) {
        alert("選手名を入力してください");
        return;
    }

    if (players.some(player => player.name === name)) {
        alert("同じ名前の選手が登録されています");
        return;
    }

    players.push({
        id: createId(),
        name: name,
        createdAt: new Date().toISOString()
    });

    saveData("tt_players", players);

    input.value = "";

    updateLists();
}


// 技術登録
function addTechnique() {
    const input = document.getElementById("newTechnique");
    const name = input.value.trim();

    if (!name) {
        alert("技術名を入力してください");
        return;
    }

    if (techniques.some(technique => technique.name === name)) {
        alert("すでに登録されています");
        return;
    }

    techniques.push({
        id: createId(),
        name: name
    });

    saveData("tt_techniques", techniques);

    input.value = "";

    updateLists();
}


// 一覧表示
function renderList(elementId, items) {
    const container = document.getElementById(elementId);

    container.innerHTML = "";

    items.forEach(item => {
        const div = document.createElement("div");

        div.className = "list-item";
        div.textContent = item.name;

        container.appendChild(div);
    });
}


// 選択肢の作成
function renderOptions(elementId, items) {
    const select = document.getElementById(elementId);
    const previousValue = select.value;

    select.innerHTML = "";

    items.forEach(item => {
        const option = document.createElement("option");

        option.value = item.id;
        option.textContent = item.name;

        select.appendChild(option);
    });

    if (items.some(item => item.id === previousValue)) {
        select.value = previousValue;
    }
}


// 一覧の更新
function updateLists() {
    renderList("playerList", players);
    renderList("techniqueList", techniques);

    renderOptions("player", players);
    renderOptions("technique", techniques);
}


// 未送信件数の更新
function updatePendingCount() {
    document.getElementById("pendingCount").textContent =
        pendingRecords.length;
}


// 記録設定画面
function openSetup() {
    if (players.length === 0) {
        alert("先に選手を登録してください");

        showScreen("players");
        return;
    }

    showScreen("setup");
}


// 記録開始
function startRecord() {
    const playerId = document.getElementById("player").value;

    const techniqueId =
        document.getElementById("technique").value;

    const player = players.find(p => p.id === playerId);

    const technique =
        techniques.find(t => t.id === techniqueId);

    if (!player || !technique) {
        alert("選手と技術を選択してください");
        return;
    }

    currentRecord = {
        id: createId(),

        analysisType: "practice",

        playerId: player.id,
        playerName: player.name,

        techniqueId: technique.id,
        techniqueName: technique.name,

        side: document.getElementById("side").value,

        startedAt: new Date().toISOString(),

        endedAt: null,

        shots: []
    };

    saveData("tt_current", currentRecord);

    updateCounts();
    showScreen("record");
}


// 1球記録
function addShot(result) {
    if (!currentRecord) return;

    currentRecord.shots.push({
        shotNumber: currentRecord.shots.length + 1,
        result: result,
        recordedAt: new Date().toISOString()
    });

    saveData("tt_current", currentRecord);

    updateCounts();
}


// 1球取り消し
function undoShot() {
    if (!currentRecord || currentRecord.shots.length === 0) {
        return;
    }

    currentRecord.shots.pop();

    saveData("tt_current", currentRecord);

    updateCounts();
}


// 回数の更新
function updateCounts() {
    const counts = {
        success: 0,
        net: 0,
        over: 0,
        miss: 0
    };

    currentRecord.shots.forEach(shot => {
        counts[shot.result]++;
    });

    const sideName =
        currentRecord.side === "forehand"
        ? "フォア"
        : "バック";

    document.getElementById("recordTitle").textContent =
        `${currentRecord.playerName}｜${sideName}・${currentRecord.techniqueName}`;

    document.getElementById("totalCount").textContent =
        currentRecord.shots.length;

    Object.keys(counts).forEach(key => {
        document.getElementById(key + "Count").textContent =
            counts[key];
    });
}


// 記録終了
function finishRecord() {
    if (!currentRecord || currentRecord.shots.length === 0) {
        alert("まだ記録がありません");
        return;
    }

    if (!confirm("記録を終了しますか？")) return;

    currentRecord.endedAt = new Date().toISOString();

    if (!pendingRecords.some(r => r.id === currentRecord.id)) {
        pendingRecords.push(currentRecord);
    }

    saveData("tt_pending", pendingRecords);

    localStorage.removeItem("tt_current");

    document.getElementById("completeMessage").textContent =
        `${currentRecord.playerName}：${currentRecord.shots.length}球の記録を一時保存しました。`;

    currentRecord = null;

    showScreen("complete");
}


// 起動時の処理
saveData("tt_techniques", techniques);

updateLists();
updatePendingCount();

if (currentRecord) {
    updateCounts();
    showScreen("record");
}

// オフライン機能の登録
if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js")
        .then(() => {
            console.log("オフライン機能の登録完了");
        })
        .catch(error => {
            console.error("登録失敗:", error);
        });
}