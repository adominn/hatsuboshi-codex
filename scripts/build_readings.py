import json
import re
from pathlib import Path
import pykakasi

DATA = Path(__file__).resolve().parent.parent / "app" / "src" / "data" / "generated"
kks = pykakasi.kakasi()

# Domain-specific Gakuen Idolmaster proper-noun & mechanic kanji reading overrides
# Applied before pykakasi so compound words get exact in-game readings!
DOMAIN_OVERRIDES = [
    ("初星学園", "はつぼしがくえん"),
    ("初星フェス", "はつぼしふぇす"),
    ("初星", "はつぼし"),
    ("学園アイドルマスター", "がくえんあいどるますたー"),
    ("花海咲季", "はなみさき"),
    ("花海 咲季", "はなみ さき"),
    ("月村手毬", "つきむらてまり"),
    ("月村 手毬", "つきむら てまり"),
    ("藤田ことね", "ふじたことね"),
    ("藤田 ことね", "ふじた ことね"),
    ("有村麻央", "ありむらまお"),
    ("有村 麻央", "ありむら まお"),
    ("葛城リーリヤ", "かつらぎりーりや"),
    ("葛城 リーリヤ", "かつらぎ りーりや"),
    ("倉本千奈", "くらもとちな"),
    ("倉本 千奈", "くらもと ちな"),
    ("紫雲清夏", "しうんすみか"),
    ("紫雲 清夏", "しうん すみか"),
    ("篠澤広", "しのさわひろ"),
    ("篠澤 広", "しのさわ ひろ"),
    ("姫崎莉波", "ひめさきりなみ"),
    ("姫崎 莉波", "ひめさき りなみ"),
    ("花海佑芽", "はなみうめ"),
    ("花海 佑芽", "はなみ うめ"),
    ("十王星南", "じゅうおうせな"),
    ("十王 星南", "じゅうおう せな"),
    ("秦谷美鈴", "はたやみすず"),
    ("秦谷 美鈴", "はたや みすず"),
    ("雨夜燕", "あまやつばめ"),
    ("雨夜 燕", "あまや つばめ"),
    ("根緒亜紗里", "ねおあさり"),
    ("根緒 亜紗里", "ねお あさり"),
    ("氷渡香名江", "ひわたりかなえ"),
    ("氷渡 香名江", "ひわたり かなえ"),
    ("好印象", "こういんしょう"),
    ("絶好調", "ぜっこうちょう"),
    ("好調", "こうちょう"),
    ("集中", "しゅうちゅう"),
    ("やる気", "やるき"),
    ("温存", "おんぞん"),
    ("強気", "つよき"),
    ("全力", "ぜんりょく"),
    ("元気", "げんき"),
    ("体力", "たいりょく"),
    ("指針", "ししん"),
    ("可愛い", "かわいい"),
    ("手拍子", "てびょうし"),
    ("励まし", "はげまし"),
    ("国民的アイドル", "こくみんてきあいどる"),
    ("一番星", "いちばんぼし"),
]

HAS_KANJI = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf々ヶ]")


def kata_to_hira(s: str) -> str:
    out = []
    for ch in s:
        code = ord(ch)
        if 0x30A1 <= code <= 0x30F6:
            out.append(chr(code - 0x60))
        else:
            out.append(ch)
    return "".join(out)


def to_hiragana_reading(text: str) -> str:
    s = text.strip()
    if not s:
        return ""
    for k, v in DOMAIN_OVERRIDES:
        if k in s:
            s = s.replace(k, v)
    res = kks.convert(s)
    hira = "".join(seg["hira"] for seg in res)
    hira = kata_to_hira(hira)
    # Remove punctuation/spaces to keep lookup super compact
    hira = re.sub(r"[\s・。、！？!?,.\-〜～「」『』【】［］()（）♪♡♥★☆…]+", "", hira)
    return hira.lower()


unique_jp = set()


def collect(val):
    if isinstance(val, str) and val.strip():
        # Only store in dictionary if it contains Kanji (pure Hiragana/Katakana is converted dynamically in JS with 0 bytes overhead!)
        if HAS_KANJI.search(val):
            unique_jp.add(val.strip())


for fn, keys in [
    ("idols.json", ["nameJp"]),
    ("p_idols.json", ["titleJp"]),
    ("support_cards.json", ["nameJp"]),
    ("skill_cards.json", ["nameJp"]),
    ("p_items.json", ["nameJp"]),
    ("p_drinks.json", ["nameJp"]),
    ("customizations.json", ["nameJp", "name"]),
    ("events.json", ["nameJp"]),
    ("banners.json", ["nameJp"]),
]:
    arr = json.loads((DATA / fn).read_text(encoding="utf-8"))
    for row in arr:
        for k in keys:
            collect(row.get(k))
        # Also collect event chapters & missions if present
        for ch in row.get("chapters") or []:
            collect(ch.get("titleJp"))
        for ms in row.get("missions") or []:
            collect(ms.get("titleJp"))

missions = json.loads((DATA / "missions.json").read_text(encoding="utf-8"))
for m in (missions.get("daily") or []) + (missions.get("weekly") or []):
    collect(m.get("titleJp"))

readings = {}
for jp in sorted(unique_jp):
    readings[jp] = to_hiragana_reading(jp)

out_path = DATA / "readings.json"
raw_json = json.dumps(readings, ensure_ascii=False, separators=(",", ":"))
out_path.write_text(raw_json, encoding="utf-8")
print(f"Generated {len(readings)} kanji readings -> {out_path} ({len(raw_json)/1024:.1f} KB)")
for sample in ("次の桜の季節には。", "年末の初星学園事件簿", "我々に不可能はないッ！", "世界一可愛い私", "藤田 ことね", "紫雲 清夏"):
    if sample in readings:
        print(" ", sample, "->", readings[sample])
