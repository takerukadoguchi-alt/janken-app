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
    var hands = [
        { name: 'グー', emoji: '✊' },   // 0番
        { name: 'チョキ', emoji: '✌️' }, // 1番
        { name: 'パー', emoji: '🖐' }    // 2番
    ];

    // 戦績を数えておく箱（最初は全部0）
    var winCount = 0;
    var loseCount = 0;
    var drawCount = 0;

    // 勝負中かどうかの目印。true のあいだは連打できないようにする
    var isPlaying = false;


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
        var myNumber = Number($(this).attr('data-hand'));

        // コンピュータの手をランダムに決める
        // Math.random() … 0以上1未満のランダムな小数（例 0.7312…）
        // ×3 して Math.floor（小数点以下を切り捨て）すると 0・1・2 のどれかになる
        var pcNumber = Math.floor(Math.random() * 3);

        // ---- 演出：まず「じゃんけん…」と出して、少し待ってから結果を出す ----
        $('#my_hand').text('✊').removeClass('pop');
        $('#pc_hand').text('✊').removeClass('pop');
        $('#judgment').text('じゃんけん…').removeClass('win lose draw');
        $('.hands').addClass('disabled'); // ボタンを押せない見た目にする

        // setTimeout(関数, ミリ秒) … 指定した時間だけ待ってから実行する
        setTimeout(function () {

            // 画面に手の絵文字を表示する
            // .text() で文字を入れ替え、.addClass('pop') でアニメーションさせる
            $('#my_hand').text(hands[myNumber].emoji).addClass('pop');
            $('#pc_hand').text(hands[pcNumber].emoji).addClass('pop');

            // 勝敗を判定して画面に出す
            showResult(myNumber, pcNumber);

            // ボタンをまた押せる状態に戻す
            $('.hands').removeClass('disabled');
            isPlaying = false;

        }, 700); // 0.7秒（700ミリ秒）待つ
    });


    // -----------------------------------------------
    // 3. 勝敗を判定して表示する関数
    // -----------------------------------------------
    function showResult(myNumber, pcNumber) {

        if (myNumber === pcNumber) {
            // 同じ番号＝同じ手なので「あいこ」
            drawCount = drawCount + 1;
            $('#judgment').text('あいこ 🤝').removeClass('win lose').addClass('draw');

        } else if ((myNumber + 1) % 3 === pcNumber) {
            // ★ここがこのアプリの肝★
            // 手は グー(0) → チョキ(1) → パー(2) → グー(0) … の順に並んでいて、
            // 「自分の“次”の手」を相手が出していたら、自分の勝ち。
            //   グー(0) の次は チョキ(1) → 相手がチョキなら勝ち ◯
            //   チョキ(1) の次は パー(2)  → 相手がパーなら勝ち ◯
            //   パー(2) の次は 2+1=3 だが、% 3（3で割った余り）で 0 に戻る → 相手がグーなら勝ち ◯
            winCount = winCount + 1;
            $('#judgment').text('勝ち！ 🎉').removeClass('lose draw').addClass('win');

        } else {
            // 上のどちらでもなければ負け
            loseCount = loseCount + 1;
            $('#judgment').text('負け… 😢').removeClass('win draw').addClass('lose');
        }

        // 戦績の数字を画面に反映する
        updateScore();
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
        updateScore();

        // 表示も最初の状態に戻す
        $('#my_hand').text('❓').removeClass('pop');
        $('#pc_hand').text('❓').removeClass('pop');
        $('#judgment').text('手を選んでね').removeClass('win lose draw');
    });

});
