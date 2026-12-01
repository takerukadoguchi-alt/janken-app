// ===================================================
// じゃんけんアプリ
// ===================================================
// $(function () { ... }) は
// 「HTMLが全部読み込み終わってから、中の処理を実行してね」という意味。
$(function () {

    // -----------------------------------------------
    // 1. データの準備
    // -----------------------------------------------
    // 手を「番号」で管理する。0=グー、1=チョキ、2=パー
    // この順番（グー → チョキ → パー）が、あとの勝敗判定でとても大事！
    // yomi は、読み上げのときに使うひらがな。
    const hands = [
        { name: 'グー', emoji: '✊', yomi: 'ぐー' },     // 0番
        { name: 'チョキ', emoji: '✌️', yomi: 'ちょき' }, // 1番
        { name: 'パー', emoji: '🖐', yomi: 'ぱー' }      // 2番
    ];

    // 戦績を数えておく箱（最初は全部0）
    let winCount = 0;
    let loseCount = 0;
    let drawCount = 0;

    // 勝負中かどうかの目印。true のあいだは連打できないようにする
    let isPlaying = false;

    // 前回の勝負があいこだったか。true なら次の掛け声は「あいこでしょ」になる
    let lastWasDraw = false;

    // 掛け声の音声ファイルを、ページを開いた時点で読み込んでおく
    const callJanken = new Audio('sound/janken.wav'); // 「じゃんけん、ぽん！」
    const callAiko = new Audio('sound/aiko.wav');     // 「あいこで、しょ！」
    callJanken.preload = 'auto';
    callAiko.preload = 'auto';

    // 掛け声の中で「ぽん！」「しょ！」と言いはじめる瞬間（ミリ秒）。
    // 音声の波形を調べて測った値。このタイミングで手を出すと、声とぴったり合う。
    const JANKEN_TIMING = 1440; // じゃん(120ms) けん(810ms)  ぽん(1440ms)
    const AIKO_TIMING = 1170;   // あいこ(120ms) で(780ms)   しょ(1170ms)


    // -----------------------------------------------
    // 2. ボタンがクリックされたときの処理
    // -----------------------------------------------
    // 「.hand-btn というクラスが付いた要素がクリックされたら、中の処理を実行」
    $('.hand-btn').on('click', function () {

        // すでに勝負中なら、何もしないで終了（連打防止）
        if (isPlaying) {
            return;
        }
        isPlaying = true;

        // $(this) は「今クリックされたボタン」のこと。
        // そのボタンの data-hand の値（0 or 1 or 2）を取り出す。
        const myNumber = Number($(this).attr('data-hand'));

        // コンピュータの手をランダムに決める
        // Math.random() … 0以上1未満のランダムな小数（例 0.7312…）
        // ×3 して Math.floor（小数点以下を切り捨て）すると 0・1・2 のどれかになる
        const pcNumber = Math.floor(Math.random() * 3);

        // ---- 演出：掛け声を鳴らし、「ぽん！」の瞬間に手を出す ----
        $('#my_hand').text('✊').removeClass('pop');
        $('#pc_hand').text('✊').removeClass('pop');
        $('.hands').addClass('disabled'); // ボタンを押せない見た目にする

        // 前回があいこだったときだけ「あいこでしょ」、それ以外は「じゃんけんぽん」
        let call, timing;
        if (lastWasDraw) {
            call = callAiko;
            timing = AIKO_TIMING;
            $('#judgment').text('あいこで…').removeClass('win lose draw');
        } else {
            call = callJanken;
            timing = JANKEN_TIMING;
            $('#judgment').text('じゃんけん…').removeClass('win lose draw');
        }

        playCall(call); // 🔊 掛け声を鳴らす

        // setTimeout(関数, ミリ秒) … 指定した時間だけ待ってから実行する
        setTimeout(function () {

            // 「ぽん！」「しょ！」と同時に、画面に手の絵文字を表示する
            // .text() で文字を入れ替え、.addClass('pop') でアニメーションさせる
            $('#my_hand').text(hands[myNumber].emoji).addClass('pop');
            $('#pc_hand').text(hands[pcNumber].emoji).addClass('pop');

            // 勝敗を判定して画面に出す。結果（'win' / 'lose' / 'draw'）が返ってくる
            const result = showResult(myNumber, pcNumber);

            // 次の掛け声を決めるために、あいこだったかどうかを覚えておく
            lastWasDraw = (result === 'draw');

            // 🔊 自分の手を読み上げる（「ぽん！」と重ならないよう少し待つ）
            setTimeout(function () {
                stopVoice();
                speak(hands[myNumber].yomi, 1.3);
            }, 300);

            // 🔊 効果音は、読み上げのあとに鳴らす
            setTimeout(function () {
                playSound(result);

                // ボタンをまた押せる状態に戻す
                $('.hands').removeClass('disabled');
                isPlaying = false;
            }, 750);

        }, timing);
    });


    // -----------------------------------------------
    // 3. 勝敗を判定して表示する関数
    // -----------------------------------------------
    function showResult(myNumber, pcNumber) {

        let result; // 判定結果をこの箱に入れて、最後に返す

        if (myNumber === pcNumber) {
            // 同じ番号＝同じ手なので「あいこ」
            result = 'draw';
            drawCount = drawCount + 1;
            $('#judgment').text('あいこ 🤝').removeClass('win lose').addClass('draw');

        } else if ((myNumber + 1) % 3 === pcNumber) {
            // ★ここがこのアプリの肝★
            // 手は グー(0) → チョキ(1) → パー(2) → グー(0) … の順に並んでいて、
            // 「自分の“次”の手」を相手が出していたら、自分の勝ち。
            //   グー(0) の次は チョキ(1) → 相手がチョキなら勝ち ◯
            //   チョキ(1) の次は パー(2)  → 相手がパーなら勝ち ◯
            //   パー(2) の次は 2+1=3 だが、% 3（3で割った余り）で 0 に戻る → 相手がグーなら勝ち ◯
            result = 'win';
            winCount = winCount + 1;
            $('#judgment').text('勝ち！ 🎉').removeClass('lose draw').addClass('win');

        } else {
            // 上のどちらでもなければ負け
            result = 'lose';
            loseCount = loseCount + 1;
            $('#judgment').text('負け… 😢').removeClass('win draw').addClass('lose');
        }

        // 戦績の数字を画面に反映する
        updateScore();

        return result; // 呼び出し元に結果を渡す（効果音を選ぶのに使う）
    }


    // -----------------------------------------------
    // 4. 戦績の表示を更新する関数
    // -----------------------------------------------
    function updateScore() {
        $('#win_count').text(winCount);
        $('#lose_count').text(loseCount);
        $('#draw_count').text(drawCount);
    }


    // -----------------------------------------------
    // 5. リセットボタン
    // -----------------------------------------------
    $('#reset_btn').on('click', function () {
        winCount = 0;
        loseCount = 0;
        drawCount = 0;
        lastWasDraw = false; // 掛け声も「じゃんけんぽん」に戻す
        updateScore();

        // 表示も最初の状態に戻す
        $('#my_hand').text('❓').removeClass('pop');
        $('#pc_hand').text('❓').removeClass('pop');
        $('#judgment').text('手を選んでね').removeClass('win lose draw');
    });


    // -----------------------------------------------
    // 6. 🔊 掛け声（音声ファイルを鳴らす）
    // -----------------------------------------------
    // new Audio('ファイルの場所') で音声ファイルを読み込み、play() で鳴らす。
    function playCall(audio) {

        audio.pause();
        audio.currentTime = 0; // 頭から鳴らす（連続で鳴らすときに必要）

        const playing = audio.play();

        // 音を鳴らせない環境でもエラーで止まらないようにする
        if (playing) {
            playing.catch(function () { });
        }
    }


    // -----------------------------------------------
    // 7. 🔊 手の読み上げ（ブラウザの読み上げ機能を使う）
    // -----------------------------------------------
    // speechSynthesis … ブラウザに最初から入っている「文字を読み上げる機能」。
    // 音声ファイルを用意しなくても、文字を渡すだけでしゃべってくれる。

    // 今しゃべっている声を止める
    function stopVoice() {
        // 対応していないブラウザでは何もしない（エラーで止まらないようにする）
        if (!window.speechSynthesis) {
            return;
        }
        window.speechSynthesis.cancel();
    }

    // 文字をしゃべらせる。pitch で声の高さを変えられる
    function speak(text, pitch) {

        if (!window.speechSynthesis) {
            return;
        }

        const voice = new SpeechSynthesisUtterance(text); // しゃべらせる内容を作る
        voice.lang = 'ja-JP'; // 日本語で読む
        voice.rate = 1.4;     // 話す速さ（1が標準。大きいほど速い）
        voice.pitch = pitch;  // 声の高さ（1が標準。大きいほど高い）

        window.speechSynthesis.speak(voice); // しゃべる！
    }


    // -----------------------------------------------
    // 8. 🔊 効果音（その場で電子音を作って鳴らす）
    // -----------------------------------------------
    // Web Audio API を使うと、音声ファイルなしで「ピッ」という音を作れる。
    let audioCtx = null; // 音を作る機械。最初はまだ作らない

    function playSound(result) {

        // 鳴らす音の高さ（Hz）を、結果によって変える
        let notes;
        if (result === 'win') {
            notes = [523, 659, 784];  // ド→ミ→ソ と上がる（明るい音）
        } else if (result === 'lose') {
            notes = [392, 330, 262];  // ソ→ミ→ド と下がる（残念な音）
        } else {
            notes = [440, 440];       // 同じ高さで2回（ピッピッ）
        }

        // 音の機械を用意する（1回だけ作って、あとは使い回す）
        if (audioCtx === null) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }

        // notes の中身を1つずつ順番に鳴らしていく
        for (let i = 0; i < notes.length; i++) {
            playNote(notes[i], i * 0.13); // 0.13秒ずつ ずらして鳴らす
        }
    }

    // 「指定した高さの音を、指定した時間に、短く鳴らす」関数
    function playNote(frequency, delay) {

        const osc = audioCtx.createOscillator(); // 音を出す部品
        const gain = audioCtx.createGain();      // 音量を調整する部品

        osc.type = 'triangle';        // 音の種類（やわらかい音）
        osc.frequency.value = frequency; // 音の高さ

        const start = audioCtx.currentTime + delay; // 鳴らし始める時刻

        // 音量を 0.3 → 0 へ下げて、「ポーン」と自然に消えるようにする
        gain.gain.setValueAtTime(0.3, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);

        osc.connect(gain);              // 音 → 音量調整 へつなぐ
        gain.connect(audioCtx.destination); // 音量調整 → スピーカー へつなぐ

        osc.start(start);       // 鳴らし始める
        osc.stop(start + 0.3);  // 0.3秒後に止める
    }

});
