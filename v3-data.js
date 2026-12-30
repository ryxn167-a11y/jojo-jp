/* JoJo JP Agent v3 — Structured Data (Word Breakdowns, Pitch, Variants, Demo Pack, Extra Scenarios, Menu Builder, Yen Converter) */
(function (global) {
  'use strict';

  // Exact word-by-word breakdown for all 48 existing PHRASES.
  // Each entry concatenates verbatim to p.jp with punctuation [〜、？。！？\s] removed.
  const PHRASE_WORDS = {
    // Greetings (g01 - g08)
    g01: [
      { japanese: 'すみません', kana: 'すみません', romaji: 'sumimasen', cantonese: '唔好意思' }
    ],
    g02: [
      { japanese: 'ありがとうございます', kana: 'ありがとうございます', romaji: 'arigatou gozaimasu', cantonese: '多謝晒' }
    ],
    g03: [
      { japanese: 'お願い', kana: 'おねがい', romaji: 'onegai', cantonese: '拜託／唔該' },
      { japanese: 'します', kana: 'します', romaji: 'shimasu', cantonese: '做（禮貌）' }
    ],
    g04: [
      { japanese: '大丈夫', kana: 'だいじょうぶ', romaji: 'daijoubu', cantonese: '冇問題／唔使' },
      { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' }
    ],
    g05: [
      { japanese: 'すみません', kana: 'すみません', romaji: 'sumimasen', cantonese: '唔好意思' },
      { japanese: 'もう', kana: 'もう', romaji: 'mou', cantonese: '再／多' },
      { japanese: '一度', kana: 'いちど', romaji: 'ichido', cantonese: '一次' },
      { japanese: 'お願い', kana: 'おねがい', romaji: 'onegai', cantonese: '拜託／唔該' },
      { japanese: 'します', kana: 'します', romaji: 'shimasu', cantonese: '做（禮貌）' }
    ],
    g06: [
      { japanese: 'ゆっくり', kana: 'ゆっくり', romaji: 'yukkuri', cantonese: '慢慢' },
      { japanese: 'お願い', kana: 'おねがい', romaji: 'onegai', cantonese: '拜託／唔該' },
      { japanese: 'します', kana: 'します', romaji: 'shimasu', cantonese: '做（禮貌）' }
    ],
    g07: [
      { japanese: '日本語', kana: 'にほんご', romaji: 'nihongo', cantonese: '日文' },
      { japanese: 'が', kana: 'が', romaji: 'ga', cantonese: '（主語助詞）' },
      { japanese: '少し', kana: 'すこし', romaji: 'sukoshi', cantonese: '少少' },
      { japanese: 'だけ', kana: 'だけ', romaji: 'dake', cantonese: '淨係／只係' },
      { japanese: '分かります', kana: 'わかります', romaji: 'wakarimasu', cantonese: '明白／識' }
    ],
    g08: [
      { japanese: '英語', kana: 'えいご', romaji: 'eigo', cantonese: '英文' },
      { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
      { japanese: '話せます', kana: 'はなせます', romaji: 'hanasemasu', cantonese: '識講' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],

    // Transport (t01 - t08)
    t01: [
      { japanese: '駅', kana: 'えき', romaji: 'eki', cantonese: '車站' },
      { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
      { japanese: 'どこ', kana: 'どこ', romaji: 'doko', cantonese: '邊度' },
      { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    t02: [
      { japanese: 'この', kana: 'この', romaji: 'kono', cantonese: '呢個／呢班' },
      { japanese: '電車', kana: 'でんしゃ', romaji: 'densha', cantonese: '電車／火車' },
      { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
      { japanese: '博多', kana: 'はかた', romaji: 'Hakata', cantonese: '博多（地名）' },
      { japanese: 'に', kana: 'に', romaji: 'ni', cantonese: '去／向' },
      { japanese: '行きます', kana: 'いきます', romaji: 'ikimasu', cantonese: '去' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    t03: [
      { japanese: '切符', kana: 'きっぷ', romaji: 'kippu', cantonese: '車飛' },
      { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
      { japanese: 'どこ', kana: 'どこ', romaji: 'doko', cantonese: '邊度' },
      { japanese: 'で', kana: 'で', romaji: 'de', cantonese: '喺（地點）／用' },
      { japanese: '買えます', kana: 'かえます', romaji: 'kaemasu', cantonese: '買到' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    t04: [
      { japanese: 'ICカード', kana: 'アイシーカード', romaji: 'IC kaado', cantonese: 'IC交通卡' },
      { japanese: 'に', kana: 'に', romaji: 'ni', cantonese: '去／向' },
      { japanese: 'チャージ', kana: 'チャージ', romaji: 'chaaji', cantonese: '增值' },
      { japanese: 'したい', kana: 'したい', romaji: 'shitai', cantonese: '想做' },
      { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' }
    ],
    t05: [
      { japanese: 'ここ', kana: 'ここ', romaji: 'koko', cantonese: '呢度' },
      { japanese: 'で', kana: 'で', romaji: 'de', cantonese: '喺（地點）／用' },
      { japanese: '降ります', kana: 'おります', romaji: 'orimasu', cantonese: '落車' }
    ],
    t06: [
      { japanese: '次', kana: 'つぎ', romaji: 'tsugi', cantonese: '下一個' },
      { japanese: 'の', kana: 'の', romaji: 'no', cantonese: '嘅' },
      { japanese: '停留所', kana: 'ていりゅうじょ', romaji: 'teiryuujo', cantonese: '車站／站牌' },
      { japanese: 'で', kana: 'で', romaji: 'de', cantonese: '喺（地點）／用' },
      { japanese: '降ります', kana: 'おります', romaji: 'orimasu', cantonese: '落車' }
    ],
    t07: [
      { japanese: '空港', kana: 'くうこう', romaji: 'kuukou', cantonese: '機場' },
      { japanese: 'まで', kana: 'まで', romaji: 'made', cantonese: '到／去到' },
      { japanese: 'いくら', kana: 'いくら', romaji: 'ikura', cantonese: '幾錢' },
      { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    t08: [
      { japanese: '乗り換え', kana: 'のりかえ', romaji: 'norikae', cantonese: '轉車' },
      { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
      { japanese: 'どこ', kana: 'どこ', romaji: 'doko', cantonese: '邊度' },
      { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],

    // Restaurant (r01 - r08)
    r01: [
      { japanese: '一人', kana: 'ひとり', romaji: 'hitori', cantonese: '一個人／一位' },
      { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' }
    ],
    r02: [
      { japanese: 'メニュー', kana: 'メニュー', romaji: 'menyuu', cantonese: '餐牌' },
      { japanese: 'を', kana: 'を', romaji: 'wo', cantonese: '（受詞助詞）' },
      { japanese: 'お願い', kana: 'おねがい', romaji: 'onegai', cantonese: '拜託／唔該' },
      { japanese: 'します', kana: 'します', romaji: 'shimasu', cantonese: '做（禮貌）' }
    ],
    r03: [
      { japanese: 'これ', kana: 'これ', romaji: 'kore', cantonese: '呢個' },
      { japanese: 'を', kana: 'を', romaji: 'wo', cantonese: '（受詞助詞）' },
      { japanese: 'ください', kana: 'ください', romaji: 'kudasai', cantonese: '唔該俾我' }
    ],
    r04: [
      { japanese: 'おすすめ', kana: 'おすすめ', romaji: 'osusume', cantonese: '推介／招牌' },
      { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
      { japanese: '何', kana: 'なん', romaji: 'nan', cantonese: '乜嘢' },
      { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    r05: [
      { japanese: '辛くない', kana: 'からくない', romaji: 'karakunai', cantonese: '唔辣' },
      { japanese: 'の', kana: 'の', romaji: 'no', cantonese: '嘅' },
      { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
      { japanese: 'あります', kana: 'あります', romaji: 'arimasu', cantonese: '有' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    r06: [
      { japanese: '水', kana: 'みず', romaji: 'mizu', cantonese: '水' },
      { japanese: 'を', kana: 'を', romaji: 'wo', cantonese: '（受詞助詞）' },
      { japanese: 'ください', kana: 'ください', romaji: 'kudasai', cantonese: '唔該俾我' }
    ],
    r07: [
      { japanese: 'お会計', kana: 'おかいけい', romaji: 'okaikei', cantonese: '埋單／結帳' },
      { japanese: 'お願い', kana: 'おねがい', romaji: 'onegai', cantonese: '拜託／唔該' },
      { japanese: 'します', kana: 'します', romaji: 'shimasu', cantonese: '做（禮貌）' }
    ],
    r08: [
      { japanese: '別々に', kana: 'べつべつに', romaji: 'betsubetsu ni', cantonese: '分開／各俾各' },
      { japanese: '払えます', kana: 'はらえます', romaji: 'haraemasu', cantonese: '俾到錢' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],

    // Shopping (s01 - s08)
    s01: [
      { japanese: 'いくら', kana: 'いくら', romaji: 'ikura', cantonese: '幾錢' },
      { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    s02: [
      { japanese: '袋', kana: 'ふくろ', romaji: 'fukuro', cantonese: '膠袋' },
      { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
      { japanese: 'いりません', kana: 'いりません', romaji: 'irimasen', cantonese: '唔需要／唔使' }
    ],
    s03: [
      { japanese: '温めて', kana: 'あたためて', romaji: 'atatamete', cantonese: '加熱／叮熱' },
      { japanese: 'ください', kana: 'ください', romaji: 'kudasai', cantonese: '唔該俾我' }
    ],
    s04: [
      { japanese: '免税', kana: 'めんぜい', romaji: 'menzei', cantonese: '免稅' },
      { japanese: 'できます', kana: 'できます', romaji: 'dekimasu', cantonese: '做得到／可以' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    s05: [
      { japanese: '試着', kana: 'しちゃく', romaji: 'shichaku', cantonese: '試身' },
      { japanese: 'できます', kana: 'できます', romaji: 'dekimasu', cantonese: '做得到／可以' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    s06: [
      { japanese: 'カード', kana: 'カード', romaji: 'kaado', cantonese: '信用卡／卡' },
      { japanese: 'で', kana: 'で', romaji: 'de', cantonese: '喺（地點）／用' },
      { japanese: '払えます', kana: 'はらえます', romaji: 'haraemasu', cantonese: '俾到錢' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    s07: [
      { japanese: 'もう', kana: 'もう', romaji: 'mou', cantonese: '再／多' },
      { japanese: '少し', kana: 'すこし', romaji: 'sukoshi', cantonese: '少少' },
      { japanese: '大きい', kana: 'おおきい', romaji: 'ookii', cantonese: '大／大碼' },
      { japanese: 'の', kana: 'の', romaji: 'no', cantonese: '嘅' },
      { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
      { japanese: 'あります', kana: 'あります', romaji: 'arimasu', cantonese: '有' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    s08: [
      { japanese: 'これ', kana: 'これ', romaji: 'kore', cantonese: '呢個' },
      { japanese: '見てる', kana: 'みてる', romaji: 'miteru', cantonese: '睇緊' },
      { japanese: 'だけ', kana: 'だけ', romaji: 'dake', cantonese: '淨係／只係' },
      { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' }
    ],

    // Hotel (h01 - h08)
    h01: [
      { japanese: 'チェックイン', kana: 'チェックイン', romaji: 'chekkuin', cantonese: '辦理入住' },
      { japanese: 'お願い', kana: 'おねがい', romaji: 'onegai', cantonese: '拜託／唔該' },
      { japanese: 'します', kana: 'します', romaji: 'shimasu', cantonese: '做（禮貌）' }
    ],
    h02: [
      { japanese: '予約', kana: 'よやく', romaji: 'yoyaku', cantonese: '預約／訂房' },
      { japanese: 'して', kana: 'して', romaji: 'shite', cantonese: '做（連接形）' },
      { japanese: 'います', kana: 'います', romaji: 'imasu', cantonese: '緊／咗' }
    ],
    h03: [
      { japanese: '荷物', kana: 'にもつ', romaji: 'nimotsu', cantonese: '行李' },
      { japanese: 'を', kana: 'を', romaji: 'wo', cantonese: '（受詞助詞）' },
      { japanese: '預かって', kana: 'あずかって', romaji: 'azukatte', cantonese: '寄存／代管' },
      { japanese: 'もらえます', kana: 'もらえます', romaji: 'moraemasu', cantonese: '可唔可以幫我' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    h04: [
      { japanese: '朝ごはん', kana: 'あさごはん', romaji: 'asagohan', cantonese: '早餐' },
      { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
      { japanese: '何時', kana: 'なんじ', romaji: 'nanji', cantonese: '幾點' },
      { japanese: 'から', kana: 'から', romaji: 'kara', cantonese: '開始／由' },
      { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    h05: [
      { japanese: 'Wi-Fi', kana: 'ワイファイ', romaji: 'Wi-Fi', cantonese: 'Wi-Fi無線網絡' },
      { japanese: 'の', kana: 'の', romaji: 'no', cantonese: '嘅' },
      { japanese: 'パスワード', kana: 'パスワード', romaji: 'pasuwaado', cantonese: '密碼' },
      { japanese: 'を', kana: 'を', romaji: 'wo', cantonese: '（受詞助詞）' },
      { japanese: '教えて', kana: 'おしえて', romaji: 'oshiete', cantonese: '話我知／教' },
      { japanese: 'ください', kana: 'ください', romaji: 'kudasai', cantonese: '唔該俾我' }
    ],
    h06: [
      { japanese: 'タオル', kana: 'タオル', romaji: 'taoru', cantonese: '毛巾' },
      { japanese: 'を', kana: 'を', romaji: 'wo', cantonese: '（受詞助詞）' },
      { japanese: 'もう', kana: 'もう', romaji: 'mou', cantonese: '再／多' },
      { japanese: '一枚', kana: 'いちまい', romaji: 'ichimai', cantonese: '一張／一條' },
      { japanese: 'お願い', kana: 'おねがい', romaji: 'onegai', cantonese: '拜託／唔該' },
      { japanese: 'します', kana: 'します', romaji: 'shimasu', cantonese: '做（禮貌）' }
    ],
    h07: [
      { japanese: 'チェックアウト', kana: 'チェックアウト', romaji: 'chekkuauto', cantonese: '退房' },
      { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
      { japanese: '何時', kana: 'なんじ', romaji: 'nanji', cantonese: '幾點' },
      { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    h08: [
      { japanese: '部屋', kana: 'へや', romaji: 'heya', cantonese: '房間' },
      { japanese: 'の', kana: 'の', romaji: 'no', cantonese: '嘅' },
      { japanese: '鍵', kana: 'かぎ', romaji: 'kagi', cantonese: '鎖匙' },
      { japanese: 'を', kana: 'を', romaji: 'wo', cantonese: '（受詞助詞）' },
      { japanese: '忘れました', kana: 'わすれました', romaji: 'wasuremashita', cantonese: '唔記得帶／漏咗' }
    ],

    // Help / Directions (d01 - d08)
    d01: [
      { japanese: 'トイレ', kana: 'トイレ', romaji: 'toire', cantonese: '廁所' },
      { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
      { japanese: 'どこ', kana: 'どこ', romaji: 'doko', cantonese: '邊度' },
      { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    d02: [
      { japanese: 'ここ', kana: 'ここ', romaji: 'koko', cantonese: '呢度' },
      { japanese: 'に', kana: 'に', romaji: 'ni', cantonese: '去／向' },
      { japanese: '行きたい', kana: 'いきたい', romaji: 'ikitai', cantonese: '想去' },
      { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' }
    ],
    d03: [
      { japanese: '道', kana: 'みち', romaji: 'michi', cantonese: '路' },
      { japanese: 'に', kana: 'に', romaji: 'ni', cantonese: '去／向' },
      { japanese: '迷いました', kana: 'まよいました', romaji: 'mayoimashita', cantonese: '蕩失路' }
    ],
    d04: [
      { japanese: '助けて', kana: 'たすけて', romaji: 'tasukete', cantonese: '救／幫手' },
      { japanese: 'ください', kana: 'ください', romaji: 'kudasai', cantonese: '唔該俾我' }
    ],
    d05: [
      { japanese: '病院', kana: 'びょういん', romaji: 'byouin', cantonese: '醫院' },
      { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
      { japanese: 'どこ', kana: 'どこ', romaji: 'doko', cantonese: '邊度' },
      { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    d06: [
      { japanese: '財布', kana: 'さいふ', romaji: 'saifu', cantonese: '銀包' },
      { japanese: 'を', kana: 'を', romaji: 'wo', cantonese: '（受詞助詞）' },
      { japanese: 'なくしました', kana: 'なくしました', romaji: 'nakushimashita', cantonese: '唔見咗' }
    ],
    d07: [
      { japanese: '写真', kana: 'しゃしん', romaji: 'shashin', cantonese: '相片' },
      { japanese: 'を', kana: 'を', romaji: 'wo', cantonese: '（受詞助詞）' },
      { japanese: '撮って', kana: 'とって', romaji: 'totte', cantonese: '影（相）' },
      { japanese: 'もらえます', kana: 'もらえます', romaji: 'moraemasu', cantonese: '可唔可以幫我' },
      { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
    ],
    d08: [
      { japanese: 'もう', kana: 'もう', romaji: 'mou', cantonese: '再／多' },
      { japanese: '一度', kana: 'いちど', romaji: 'ichido', cantonese: '一次' },
      { japanese: '言って', kana: 'いって', romaji: 'itte', cantonese: '講' },
      { japanese: 'ください', kana: 'ください', romaji: 'kudasai', cantonese: '唔該俾我' }
    ]
  };

  // Japanese Pitch Accent hints (＼ = pitch drop downstep, ／ = rising)
  const PHRASE_PITCH = {
    g01: 'すみませ＼ん（高→低）',
    g02: 'あ＼りがとう ございま＼す',
    g03: 'おねがいしま＼す（平上微降）',
    g04: 'だいじょ＼うぶ です',
    g05: 'すみませ＼ん、も＼う いちど おねがいしま＼す',
    g06: 'ゆっく＼り おねがいしま＼す',
    g07: 'にほんごが すこ＼しだけ わかりま＼す',
    g08: 'えいごは はなせま＼すか↗',
    t01: 'え＼きは ど＼こですか↗',
    t02: 'この でんしゃは はかたに いきま＼すか↗',
    t03: 'きっぷは ど＼こで かえま＼すか↗',
    t04: 'アイシーカ＼ードに チャ＼ージ したいで＼す',
    t05: 'ここで おりま＼す',
    t06: 'つぎ＼の ていりゅうじょで おりま＼す',
    t07: 'くうこうま＼で い＼くらですか↗',
    t08: 'のりかえは ど＼こですか↗',
    r01: 'ひと＼りです',
    r02: 'メ＼ニューを おねがいしま＼す',
    r03: 'これを くださ＼い',
    r04: 'おすすめは な＼んですか↗',
    r05: 'からくな＼いのは ありま＼すか↗',
    r06: 'みずを くださ＼い',
    r07: 'おかいけ＼い おねがいしま＼す',
    r08: 'べつべつに はらえま＼すか↗',
    s01: 'い＼くらですか↗',
    s02: 'ふくろ＼は いりませ＼ん',
    s03: 'あたため＼て くださ＼い',
    s04: 'めんぜい できま＼すか↗',
    s05: 'しちゃく できま＼すか↗',
    s06: 'カ＼ードで はらえま＼すか↗',
    s07: 'も＼う すこ＼し おおき＼いのは ありま＼すか↗',
    s08: 'これ、み＼てる だけで＼す',
    h01: 'チェックイ＼ン おねがいしま＼す',
    h02: 'よやく していま＼す',
    h03: 'に＼もつを あずか＼って もらえま＼すか↗',
    h04: 'あさご＼はんは な＼んじから ですか↗',
    h05: 'ワイファイの パスワ＼ードを おしえて くださ＼い',
    h06: 'タ＼オルを も＼う いちまい おねがいしま＼す',
    h07: 'チェックア＼ウトは な＼んじですか↗',
    h08: 'へや＼の かぎ＼を わすれまし＼た',
    d01: 'ト＼イレは ど＼こですか↗',
    d02: 'ここに いきたいで＼す',
    d03: 'みちに まよいまし＼た',
    d04: 'たすけ＼て くださ＼い',
    d05: 'びょういんは ど＼こですか↗',
    d06: 'さいふを なくしまし＼た',
    d07: 'しゃしんを と＼って もらえま＼すか↗',
    d08: 'も＼う いちど いって くださ＼い'
  };

  // Casual register (普通形) variants — keyed by phrase id.
  // Phrases intentionally omitted (e.g. h01, h05) stay polite when talking to hotel staff.
  const PHRASE_VARIANTS = {
    g01: { casual: { jp: 'ごめん', furi: 'ごめん', romaji: 'gomen' } },
    g02: { casual: { jp: 'ありがとう', furi: 'ありがとう', romaji: 'arigatou' } },
    g03: { casual: { jp: 'お願い', furi: 'おねがい', romaji: 'onegai' } },
    g04: { casual: { jp: '大丈夫', furi: 'だいじょうぶ', romaji: 'daijoubu' } },
    g05: { casual: { jp: 'ごめん、もう一度お願い', furi: 'ごめん、もういちど おねがい', romaji: 'gomen, mou ichido onegai' } },
    g06: { casual: { jp: 'ゆっくりお願い', furi: 'ゆっくり おねがい', romaji: 'yukkuri onegai' } },
    g07: { casual: { jp: '日本語が少しだけ分かる', furi: 'にほんごが すこしだけ わかる', romaji: 'nihongo ga sukoshi dake wakaru' } },
    g08: { casual: { jp: '英語話せる？', furi: 'えいご はなせる？', romaji: 'eigo hanaseru?' } },
    t01: { casual: { jp: '〜駅どこ？', furi: 'えき どこ？', romaji: 'eki doko?' } },
    t02: { casual: { jp: 'この電車、博多に行く？', furi: 'このでんしゃ、はかたに いく？', romaji: 'kono densha, Hakata ni iku?' } },
    t03: { casual: { jp: '切符どこで買える？', furi: 'きっぷ どこで かえる？', romaji: 'kippu doko de kaeru?' } },
    t04: { casual: { jp: 'ICカードにチャージしたい', furi: 'アイシーカードに チャージしたい', romaji: 'IC kaado ni chaaji shitai' } },
    t05: { casual: { jp: 'ここで降りる', furi: 'ここで おりる', romaji: 'koko de oriru' } },
    t06: { casual: { jp: '次の停留所で降りる', furi: 'つぎの ていりゅうじょで おりる', romaji: 'tsugi no teiryuujo de oriru' } },
    t07: { casual: { jp: '空港までいくら？', furi: 'くうこうまで いくら？', romaji: 'kuukou made ikura?' } },
    t08: { casual: { jp: '乗り換えどこ？', furi: 'のりかえ どこ？', romaji: 'norikae doko?' } },
    r01: { casual: { jp: '一人', furi: 'ひとり', romaji: 'hitori' } },
    r02: { casual: { jp: 'メニューお願い', furi: 'メニュー おねがい', romaji: 'menyuu onegai' } },
    r03: { casual: { jp: 'これちょうだい', furi: 'これ ちょうだい', romaji: 'kore choudai' } },
    r04: { casual: { jp: 'おすすめ何？', furi: 'おすすめ なに？', romaji: 'osusume nani?' } },
    r05: { casual: { jp: '辛くないのある？', furi: 'からくないの ある？', romaji: 'karakunai no aru?' } },
    r06: { casual: { jp: '水ちょうだい', furi: 'みず ちょうだい', romaji: 'mizu choudai' } },
    r07: { casual: { jp: 'お会計お願い', furi: 'おかいけい おねがい', romaji: 'okaikei onegai' } },
    r08: { casual: { jp: '別々に払える？', furi: 'べつべつに はらえる？', romaji: 'betsubetsu ni haraeru?' } },
    s01: { casual: { jp: 'いくら？', furi: 'いくら？', romaji: 'ikura?' } },
    s02: { casual: { jp: '袋はいらない', furi: 'ふくろは いらない', romaji: 'fukuro wa iranai' } },
    s03: { casual: { jp: '温めて', furi: 'あたためて', romaji: 'atatamete' } },
    s04: { casual: { jp: '免税できる？', furi: 'めんぜい できる？', romaji: 'menzei dekiru?' } },
    s05: { casual: { jp: '試着できる？', furi: 'しちゃく できる？', romaji: 'shichaku dekiru?' } },
    s06: { casual: { jp: 'カードで払える？', furi: 'カードで はらえる？', romaji: 'kaado de haraeru?' } },
    s07: { casual: { jp: 'もう少し大きいのある？', furi: 'もうすこし おおきいの ある？', romaji: 'mou sukoshi ookii no aru?' } },
    s08: { casual: { jp: 'これ、見てるだけ', furi: 'これ、みてるだけ', romaji: 'kore, miteru dake' } },
    // h01 intentionally omitted -> stays polite (チェックインお願いします)
    h02: { casual: { jp: '予約してる', furi: 'よやく してる', romaji: 'yoyaku shiteru' } },
    h03: { casual: { jp: '荷物預かってもらえる？', furi: 'にもつ あずかって もらえる？', romaji: 'nimotsu azukatte moraeru?' } },
    h04: { casual: { jp: '朝ごはん何時から？', furi: 'あさごはん なんじから？', romaji: 'asagohan nanji kara?' } },
    // h05 intentionally omitted -> stays polite (Wi-Fiのパスワードを教えてください)
    h06: { casual: { jp: 'タオルもう一枚お願い', furi: 'タオル もういちまい おねがい', romaji: 'taoru mou ichimai onegai' } },
    h07: { casual: { jp: 'チェックアウト何時？', furi: 'チェックアウト なんじ？', romaji: 'chekkuauto nanji?' } },
    h08: { casual: { jp: '部屋の鍵忘れた', furi: 'へやの かぎ わすれた', romaji: 'heya no kagi wasureta' } },
    d01: { casual: { jp: 'トイレどこ？', furi: 'トイレ どこ？', romaji: 'toire doko?' } },
    d02: { casual: { jp: 'ここに行きたい', furi: 'ここに いきたい', romaji: 'koko ni ikitai' } },
    d03: { casual: { jp: '道に迷った', furi: 'みちに まよった', romaji: 'michi ni mayotta' } },
    d04: { casual: { jp: '助けて！', furi: 'たすけて！', romaji: 'tasukete!' } },
    d05: { casual: { jp: '病院どこ？', furi: 'びょういん どこ？', romaji: 'byouin doko?' } },
    d06: { casual: { jp: '財布なくした', furi: 'さいふ なくした', romaji: 'saifu nakushita' } },
    d07: { casual: { jp: '写真撮ってもらえる？', furi: 'しゃしん とってもらえる？', romaji: 'shashin totte moraeru?' } },
    d08: { casual: { jp: 'もう一度言って', furi: 'もういちど いって', romaji: 'mou ichido itte' } }
  };

  // Casual suffix overrides for the 4 existing SLOT_FRAMES
  const SLOT_CASUAL_SUFFIXES = [
    { suffixJp: 'ちょうだい', suffixRomaji: ' choudai' },
    { suffixJp: 'どこ？', suffixRomaji: ' doko?' },
    { suffixJp: 'お願い', suffixRomaji: ' onegai' },
    { suffixJp: 'いくら？', suffixRomaji: ' ikura?' }
  ];

  // Built-in demo sentence-mining pack strictly following the fixed schema
  const DEMO_MINED_PACK = {
    packName: '便利店實戰 01',
    source: 'JoJo 內置示範（便利店／車站真實用語）',
    lines: [
      {
        japanese: 'レシートは大丈夫です',
        kana: 'レシートは だいじょうぶです',
        romaji: 'reshiito wa daijoubu desu',
        cantonese: '收據唔使喇',
        words: [
          { japanese: 'レシート', kana: 'レシート', romaji: 'reshiito', cantonese: '收據' },
          { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
          { japanese: '大丈夫', kana: 'だいじょうぶ', romaji: 'daijoubu', cantonese: '冇問題／唔使' },
          { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' }
        ],
        note: '便利店店員俾單嗰陣常用，微笑搖手講就得，同「袋は大丈夫です」一樣萬用。'
      },
      {
        japanese: 'ポイントカードはお持ちですか？',
        kana: 'ポイントカードは おもちですか',
        romaji: 'pointo kaado wa omochi desu ka',
        cantonese: '你有冇積分卡？',
        words: [
          { japanese: 'ポイントカード', kana: 'ポイントカード', romaji: 'pointo kaado', cantonese: '積分卡' },
          { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
          { japanese: 'お持ち', kana: 'おもち', romaji: 'omochi', cantonese: '帶有（敬語）' },
          { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' },
          { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
        ],
        note: '收銀一定會聽到！冇就答「大丈夫です」或者「ないです」。'
      },
      {
        japanese: 'Suicaでお願いします',
        kana: 'スイカで おねがいします',
        romaji: 'Suica de onegai shimasu',
        cantonese: '唔該用Suica俾錢',
        words: [
          { japanese: 'Suica', kana: 'スイカ', romaji: 'Suica', cantonese: 'Suica交通卡（西瓜卡）' },
          { japanese: 'で', kana: 'で', romaji: 'de', cantonese: '喺（地點）／用' },
          { japanese: 'お願い', kana: 'おねがい', romaji: 'onegai', cantonese: '拜託／唔該' },
          { japanese: 'します', kana: 'します', romaji: 'shimasu', cantonese: '做（禮貌）' }
        ],
        note: '可以將 Suica 換做 PASMO、ICOCA 或者現金「現金でお願いします」。'
      },
      {
        japanese: 'この切符で改札を通れますか？',
        kana: 'このきっぷで かいさつを とおれますか',
        romaji: 'kono kippu de kaisatsu wo tooremasu ka',
        cantonese: '用呢張車飛過唔過到閘？',
        words: [
          { japanese: 'この', kana: 'この', romaji: 'kono', cantonese: '呢個／呢班' },
          { japanese: '切符', kana: 'きっぷ', romaji: 'kippu', cantonese: '車飛' },
          { japanese: 'で', kana: 'で', romaji: 'de', cantonese: '喺（地點）／用' },
          { japanese: '改札', kana: 'かいさつ', romaji: 'kaisatsu', cantonese: '入閘口／閘機' },
          { japanese: 'を', kana: 'を', romaji: 'wo', cantonese: '（受詞助詞）' },
          { japanese: '通れます', kana: 'とおれます', romaji: 'tooremasu', cantonese: '過得到' },
          { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
        ],
        note: '分唔清特急券定乘車券可唔可以直接嘟閘，指住張飛問站員。'
      },
      {
        japanese: '終電は何時ですか？',
        kana: 'しゅうでんは なんじですか',
        romaji: 'shuuden wa nanji desu ka',
        cantonese: '尾班車幾點？',
        words: [
          { japanese: '終電', kana: 'しゅうでん', romaji: 'shuuden', cantonese: '尾班車' },
          { japanese: 'は', kana: 'は', romaji: 'wa', cantonese: '（主題助詞）' },
          { japanese: '何時', kana: 'なんじ', romaji: 'nanji', cantonese: '幾點' },
          { japanese: 'です', kana: 'です', romaji: 'desu', cantonese: '係（禮貌）' },
          { japanese: 'か', kana: 'か', romaji: 'ka', cantonese: '（疑問）嗎' }
        ],
        note: '夜晚飲嘢玩晏咗必問！錯過終電就要搭貴價的士喇。'
      }
    ]
  };

  // 3 New travel scenarios (to expand from 5 -> 8 scenarios)
  const EXTRA_MISSIONS = [
    {
      id: 'onsen',
      loc: '溫泉旅館',
      title: '溫泉旅館入住與泡湯',
      desc: '到傳統溫泉旅館：確認晚飯時間、問浸溫泉規則同揀浴衣。',
      steps: [
        {
          role: '仲居（女將）',
          jp: 'ようこそお越しくださいました。夕食は何時になさいますか？',
          romaji: 'youkoso okoshi kudasaimashita. yuushoku wa nanji ni nasaimasu ka',
          zh: '歡迎蒞臨。請問晚飯想揀幾點食？',
          choices: [
            {
              jp: '6時半でお願いします',
              romaji: 'rokujihan de onegai shimasu',
              ok: true,
              fb: '啱！用「時間＋でお願いします」答，自然又有禮貌。'
            },
            {
              jp: '夕食をください',
              romaji: 'yuushoku wo kudasai',
              ok: false,
              fb: "人哋問緊時間，唔係問你要唔要晚飯呀。"
            },
            {
              jp: 'チェックアウトは11時です',
              romaji: 'chekkuauto wa juuichiji desu',
              ok: false,
              fb: '答非所問，呢句係講退房時間，唔係晚飯。'
            }
          ]
        },
        {
          role: '仲居（女將）',
          jp: '大浴場は2階でございます。タトゥーはありますか？',
          romaji: 'daiyokujou wa nikai de gozaimasu. tatuu wa arimasu ka',
          zh: '大浴場喺二樓。請問你有冇紋身？',
          choices: [
            {
              jp: 'いいえ、ありません',
              romaji: 'iie, arimasen',
              ok: true,
              fb: '啱！冇紋身就答「ありません」。如果有細紋身可以問有冇貸切風呂。'
            },
            {
              jp: '大浴場はどこですか？',
              romaji: 'daiyokujou wa doko desu ka',
              ok: false,
              fb: '佢啱啱先講咗喺二樓，仲問喺邊就顯得冇聽書。'
            },
            {
              jp: 'タトゥーをお願いします',
              romaji: 'tatuu wo onegai shimasu',
              ok: false,
              fb: '「唔該俾個紋身我」——旅館唔係紋身舖呀！'
            }
          ]
        },
        {
          role: '仲居（女將）',
          jp: '浴衣のサイズはどれがいいですか？',
          romaji: 'yukata no saizu wa dore ga ii desu ka',
          zh: '請問浴衣想要邊個碼？',
          choices: [
            {
              jp: 'Mサイズをお願いします',
              romaji: 'emu saizu wo onegai shimasu',
              ok: true,
              fb: '啱！S / M / L 加「サイズをお願いします」最清楚。'
            },
            {
              jp: '浴衣を食べます',
              romaji: 'yukata wo tabemasu',
              ok: false,
              fb: '浴衣係著嘅，唔係食落肚㗎！'
            },
            {
              jp: '別々に払えますか？',
              romaji: 'betsubetsu ni haraemasu ka',
              ok: false,
              fb: '浴衣通常包喺房價入面，唔使問AA制。'
            }
          ]
        },
        {
          role: '仲居（女將）',
          jp: 'ごゆっくりお過ごしください。',
          romaji: 'goyukkuri osugoshi kudasai',
          zh: '祝你享受愉快時光。',
          choices: [
            {
              jp: 'ありがとうございます',
              romaji: 'arigatou gozaimasu',
              ok: true,
              fb: '啱！微笑回一句多謝，就可以去浸溫泉放鬆喇。'
            },
            {
              jp: 'ゆっくりお願いします',
              romaji: 'yukkuri onegai shimasu',
              ok: false,
              fb: '呢句係叫人講嘢講慢啲，而家係人哋祝福你。'
            },
            {
              jp: '道に迷いました',
              romaji: 'michi ni mayoimashita',
              ok: false,
              fb: '未行就話蕩失路，太心急喇。'
            }
          ]
        }
      ]
    },
    {
      id: 'ramen',
      loc: '拉麵店',
      title: '拉麵店客製化落單',
      desc: '入屋台或拉麵店：揀麵硬度、走蔥、唔辣同追加配料。',
      steps: [
        {
          role: '店員',
          jp: '麺の硬さはどうしますか？',
          romaji: 'men no katasa wa dou shimasu ka',
          zh: '麵嘅軟硬度想點揀？',
          choices: [
            {
              jp: 'かためでお願いします',
              romaji: 'katame de onegai shimasu',
              ok: true,
              fb: '啱！「かため」係偏硬，「ふつう」普通，「やわらかめ」偏軟。'
            },
            {
              jp: '硬いのはありません',
              romaji: 'katai no wa arimasen',
              ok: false,
              fb: '呢句似話舖頭冇硬麵，唔係你點單嘅要求。'
            },
            {
              jp: '麺はいりません',
              romaji: 'men wa irimasen',
              ok: false,
              fb: '去拉麵店話唔要麵，店員只會俾碗湯你。'
            }
          ]
        },
        {
          role: '店員',
          jp: 'ネギとニンニクは入れますか？',
          romaji: 'negi to ninniku wa iremasu ka',
          zh: '要唔要加蔥同蒜蓉？',
          choices: [
            {
              jp: 'ネギ抜きでお願いします',
              romaji: 'negi nuki de onegai shimasu',
              ok: true,
              fb: '啱！「〜抜き」即係走某樣配料，走蔥走芫荽都用得。'
            },
            {
              jp: 'ネギを温めてください',
              romaji: 'negi wo atatamete kudasai',
              ok: false,
              fb: '叫人淨係叮熱啲蔥？好怪㗎。'
            },
            {
              jp: 'ネギが大好きです',
              romaji: 'negi ga daisuki desu',
              ok: false,
              fb: '講「我超鍾意蔥」得個知字，落單講「ありで／多めで」先清楚。'
            }
          ]
        },
        {
          role: '店員',
          jp: '辛いタレは入れますか？',
          romaji: 'karai tare wa iremasu ka',
          zh: '要唔要加辣醬？',
          choices: [
            {
              jp: '辛くないのがいいです',
              romaji: 'karakunai no ga ii desu',
              ok: true,
              fb: '啱！唔食得辣直接講「辛くないのがいいです」或者「なしで」。'
            },
            {
              jp: '全部辛いですね',
              romaji: 'zenbu karai desu ne',
              ok: false,
              fb: '人哋問你個人口味，唔係叫你評價成間舖。'
            },
            {
              jp: 'トイレはどこですか？',
              romaji: 'toire wa doko desu ka',
              ok: false,
              fb: '問錯時候喇，答完辣唔辣先去廁所啦。'
            }
          ]
        },
        {
          role: '店員',
          jp: '替え玉はいかがですか？',
          romaji: 'kaedama wa ikaga desu ka',
          zh: '要唔要加麵底（替玉）？',
          choices: [
            {
              jp: '大丈夫です、ごちそうさま',
              romaji: 'daijoubu desu, gochisousama',
              ok: true,
              fb: '啱！食飽唔加麵就講「大丈夫です」，加句「ごちそうさま」勁地道。'
            },
            {
              jp: '替え玉はどこですか？',
              romaji: 'kaedama wa doko desu ka',
              ok: false,
              fb: '加麵係廚房煮好俾你，唔係自己去搵。'
            },
            {
              jp: '免税できますか？',
              romaji: 'menzei dekimasu ka',
              ok: false,
              fb: '食拉麵冇得免稅㗎！'
            }
          ]
        }
      ]
    },
    {
      id: 'taxi',
      loc: '的士',
      title: '搭的士與交通應急',
      desc: '上的士講目的地、要求喺邊落車、問車費同收據。',
      steps: [
        {
          role: '司機',
          jp: 'どちらまで行かれますか？',
          romaji: 'dochira made ikaremasu ka',
          zh: '請問去邊度？',
          choices: [
            {
              jp: 'ここに行きたいです',
              romaji: 'koko ni ikitai desu',
              ok: true,
              fb: '啱！遞手機地圖俾司機睇住講呢句，零誤會。'
            },
            {
              jp: 'タクシーをください',
              romaji: 'takushii wo kudasai',
              ok: false,
              fb: '你已經坐咗喺架的士入面喇。'
            },
            {
              jp: 'ここで降ります',
              romaji: 'koko de orimasu',
              ok: false,
              fb: '未開車就落車？咁不如唔好上車。'
            }
          ]
        },
        {
          role: '司機',
          jp: '高速道路を使ってもいいですか？',
          romaji: 'kousoku douro wo tsukatte mo ii desu ka',
          zh: '行高速公路得唔得？（要另付過路費）',
          choices: [
            {
              jp: 'はい、大丈夫です',
              romaji: 'hai, daijoubu desu',
              ok: true,
              fb: '啱！趕時間就應承行高速。想慳錢就講「下道でお願いします」。'
            },
            {
              jp: '高速道路はいくらですか？',
              romaji: 'kousoku douro wa ikura desu ka',
              ok: false,
              fb: '雖然問價合理，但最順應該先答得唔得或者再問大約幾錢。'
            },
            {
              jp: '荷物を預かってもらえますか？',
              romaji: 'nimotsu wo azukatte moraemasu ka',
              ok: false,
              fb: '而家唔係酒店寄存行李，係問行唔行高速。'
            }
          ]
        },
        {
          role: '司機',
          jp: 'そろそろ着きますが、どの辺で止めますか？',
          romaji: 'sorosoro tsukimasu ga, dono hen de tomemasu ka',
          zh: '就快到喇，請問喺邊個位置停車？',
          choices: [
            {
              jp: 'ここで降ります、お願いします',
              romaji: 'koko de orimasu, onegai shimasu',
              ok: true,
              fb: '啱！到咗就果斷講「ここで降ります」，司機即刻停埋一邊。'
            },
            {
              jp: '予約しています',
              romaji: 'yoyaku shite imasu',
              ok: false,
              fb: '司機唔使知你有冇訂房，佢只係想知喺邊度落客。'
            },
            {
              jp: '試着できますか？',
              romaji: 'shichaku dekimasu ka',
              ok: false,
              fb: '喺的士度試身？應該係買衫先講。'
            }
          ]
        },
        {
          role: '司機',
          jp: 'お会計は2400円です。',
          romaji: 'okaikei wa nisen yonhyaku-en desu',
          zh: '車費係 2,400 日圓。',
          choices: [
            {
              jp: 'カードで払えますか？領収書をお願いします',
              romaji: 'kaado de haraemasu ka? ryoushuusho wo onegai shimasu',
              ok: true,
              fb: '啱！先問可唔可以碌卡，有需要順便攞收據「領収書」。'
            },
            {
              jp: '辛くないのはありますか？',
              romaji: 'karakunai no wa arimasu ka',
              ok: false,
              fb: '仲以為自己坐喺拉麵店？'
            },
            {
              jp: '朝ごはんは何時からですか？',
              romaji: 'asagohan wa nanji kara desu ka',
              ok: false,
              fb: '司機唔會知你酒店早餐幾點開始㗎。'
            }
          ]
        }
      ]
    }
  ];

  // Menu Order Builder data (餐牌點菜神器)
  const MENU_ORDER_DATA = {
    items: [
      { id: 'kore', jp: 'これ', furi: 'これ', romaji: 'kore', zh: '呢個（指住餐牌）' },
      { id: 'ramen', jp: 'ラーメン', furi: 'らーめん', romaji: 'raamen', zh: '拉麵' },
      { id: 'nama', jp: '生ビール', furi: 'なまびーる', romaji: 'nama biiru', zh: '生啤' },
      { id: 'teishoku', jp: '定食', furi: 'ていしょく', romaji: 'teishoku', zh: '定食套餐' },
      { id: 'gyoza', jp: '餃子', furi: 'ぎょうざ', romaji: 'gyouza', zh: '餃子' },
      { id: 'karaage', jp: '唐揚げ', furi: 'からあげ', romaji: 'karaage', zh: '炸雞' },
      { id: 'highball', jp: 'ハイボール', furi: 'はいぼーる', romaji: 'haibooru', zh: '威士忌蘇打' },
      { id: 'gohan', jp: 'ごはん', furi: 'ごはん', romaji: 'gohan', zh: '白飯' },
      { id: 'mizu', jp: '水', furi: 'みず', romaji: 'mizu', zh: '凍水' },
      { id: 'ocha', jp: 'お茶', furi: 'おちゃ', romaji: 'ocha', zh: '茶' }
    ],
    modifiers: [
      { id: 'no_spicy', jp: '辛くないの', furi: 'からくないの', romaji: 'karakunai no', zh: '唔辣' },
      { id: 'no_negi', jp: 'ネギ抜き', furi: 'ねぎぬき', romaji: 'negi nuki', zh: '走蔥' },
      { id: 'less_rice', jp: 'ご飯少なめ', furi: 'ごはんすくなめ', romaji: 'gohan sukuname', zh: '少飯' },
      { id: 'no_ice', jp: '氷なし', furi: 'こおりなし', romaji: 'koori nashi', zh: '走冰' },
      { id: 'no_coriander', jp: 'パクチー抜き', furi: 'ぱくちーぬき', romaji: 'pakuchii nuki', zh: '走芫荽' },
      { id: 'no_wasabi', jp: 'わさび抜き', furi: 'わさびぬき', romaji: 'wasabi nuki', zh: '走芥末' },
      { id: 'allergy', jp: 'アレルギーがあります', furi: 'あれるぎーが あります', romaji: 'arerugii ga arimasu', zh: '有食物敏感' },
      { id: 'takeout', jp: '持ち帰りで', furi: 'もちかえりで', romaji: 'mochikaeri de', zh: '外賣' },
      { id: 'dinein', jp: '店内で', furi: 'てんないで', romaji: 'tennai de', zh: '堂食' }
    ],
    quantities: [
      { id: 'q1', jp: '1つ', furi: 'ひとつ', romaji: 'hitotsu', zh: '1份' },
      { id: 'q2', jp: '2つ', furi: 'ふたつ', romaji: 'futatsu', zh: '2份' },
      { id: 'q3', jp: '3つ', furi: 'みっつ', romaji: 'mittsu', zh: '3份' },
      { id: 'q4', jp: '4つ', furi: 'よっつ', romaji: 'yottsu', zh: '4份' }
    ],
    quickActions: [
      {
        id: 'bill',
        jp: 'お会計お願いします',
        casualJp: 'お会計お願い',
        furi: 'おかいけい おねがいします',
        casualFuri: 'おかいけい おねがい',
        romaji: 'okaikei onegai shimasu',
        casualRomaji: 'okaikei onegai',
        zh: '唔該埋單'
      },
      {
        id: 'split',
        jp: '別々でお願いします',
        casualJp: '別々でお願い',
        furi: 'べつべつで おねがいします',
        casualFuri: 'べつべつで おねがい',
        romaji: 'betsubetsu de onegai shimasu',
        casualRomaji: 'betsubetsu de onegai',
        zh: '唔該分開計'
      },
      {
        id: 'add',
        jp: '追加お願いします',
        casualJp: '追加お願い',
        furi: 'ついか おねがいします',
        casualFuri: 'ついか おねがい',
        romaji: 'tsuika onegai shimasu',
        casualRomaji: 'tsuika onegai',
        zh: '唔該加單'
      },
      {
        id: 'plates',
        jp: '取り皿をください',
        casualJp: '取り皿ちょうだい',
        furi: 'とりざらを ください',
        casualFuri: 'とりざら ちょうだい',
        romaji: 'torizara wo kudasai',
        casualRomaji: 'torizara choudai',
        zh: '唔該俾隻分食碟'
      },
      {
        id: 'card',
        jp: 'カードで払えますか？',
        casualJp: 'カードで払える？',
        furi: 'かーどで はらえますか',
        casualFuri: 'かーどで はらえる？',
        romaji: 'kaado de haraemasu ka',
        casualRomaji: 'kaado de haraeru?',
        zh: '可唔可以碌卡？'
      },
      {
        id: 'receipt',
        jp: '領収書をお願いします',
        casualJp: '領収書お願い',
        furi: 'りょうしゅうしょを おねがいします',
        casualFuri: 'りょうしゅうしょ おねがい',
        romaji: 'ryoushuusho wo onegai shimasu',
        casualRomaji: 'ryoushuusho onegai',
        zh: '唔該俾張收據'
      }
    ]
  };

  // Accurate Japanese Yen price converter with euphonic sound changes (連濁・促音)
  const ONES_KANA = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
  const ONES_ROMAJI = ['', 'ichi', 'ni', 'san', 'yon', 'go', 'roku', 'nana', 'hachi', 'kyuu'];
  const TENS_KANA = ['', 'じゅう', 'にじゅう', 'さんじゅう', 'よんじゅう', 'ごじゅう', 'ろくじゅう', 'ななじゅう', 'はちじゅう', 'きゅうじゅう'];
  const TENS_ROMAJI = ['', 'juu', 'nijuu', 'sanjuu', 'yonjuu', 'gojuu', 'rokujuu', 'nanajuu', 'hachijuu', 'kyuujuu'];
  const HUNDREDS_KANA = ['', 'ひゃく', 'にひゃく', 'さんびゃく', 'よんひゃく', 'ごひゃく', 'ろっぴゃく', 'ななひゃく', 'はっぴゃく', 'きゅうひゃく'];
  const HUNDREDS_ROMAJI = ['', 'hyaku', 'nihyaku', 'sanbyaku', 'yonhyaku', 'gohyaku', 'roppyaku', 'nanahyaku', 'happyaku', 'kyuuhyaku'];
  const THOUSANDS_KANA = ['', 'せん', 'にせん', 'さんぜん', 'よんせん', 'ごせん', 'ろくせん', 'ななせん', 'はっせん', 'きゅうせん'];
  const THOUSANDS_ROMAJI = ['', 'sen', 'nisen', 'sanzen', 'yonsen', 'gosen', 'rokusen', 'nanasen', 'hassen', 'kyuusen'];

  function yenToJapanese(amount) {
    const n = Math.floor(Number(amount) || 0);
    if (n <= 0) return { jp: '0円', kana: 'ぜろえん', romaji: 'zero-en' };
    const man = Math.floor(n / 10000);
    const sen = Math.floor((n % 10000) / 1000);
    const hyaku = Math.floor((n % 1000) / 100);
    const juu = Math.floor((n % 100) / 10);
    const ichi = n % 10;

    const kParts = [];
    const rParts = [];
    if (man > 0) {
      kParts.push(ONES_KANA[man] + 'まん');
      rParts.push(ONES_ROMAJI[man] + 'man');
    }
    if (sen > 0) {
      kParts.push(THOUSANDS_KANA[sen]);
      rParts.push(THOUSANDS_ROMAJI[sen]);
    }
    if (hyaku > 0) {
      kParts.push(HUNDREDS_KANA[hyaku]);
      rParts.push(HUNDREDS_ROMAJI[hyaku]);
    }
    if (juu > 0) {
      kParts.push(TENS_KANA[juu]);
      rParts.push(TENS_ROMAJI[juu]);
    }
    if (ichi > 0) {
      kParts.push(ONES_KANA[ichi]);
      rParts.push(ONES_ROMAJI[ichi]);
    }
    return {
      jp: `${n.toLocaleString('en-US')}円`,
      kana: kParts.join('') + 'えん',
      romaji: rParts.join(' ') + '-en'
    };
  }

  const YEN_TIERS = {
    hundreds: { label: '百円 (¥100–¥990)', min: 100, max: 990, step: 10 },
    thousands: { label: '千円 (¥1,000–¥9,900)', min: 1000, max: 9900, step: 100 },
    man: { label: '萬円 (¥10,000–¥50,000)', min: 10000, max: 50000, step: 500 },
    mixed: { label: '混合實戰 (¥100–¥50,000)', min: 100, max: 50000, step: 100 }
  };

  global.JOJO_V3_DATA = {
    PHRASE_WORDS,
    PHRASE_PITCH,
    PHRASE_VARIANTS,
    SLOT_CASUAL_SUFFIXES,
    DEMO_MINED_PACK,
    EXTRA_MISSIONS,
    MENU_ORDER_DATA,
    YEN_TIERS,
    yenToJapanese
  };
})(window);
