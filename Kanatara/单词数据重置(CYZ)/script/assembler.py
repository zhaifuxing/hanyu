#!/usr/bin/env python3
import csv
import json
import re
import sys
import argparse
from collections import defaultdict
from datetime import datetime

VALID_POS = {
    "noun", "verb", "adjective", "adverb", "pronoun", "numeral",
    "particle", "interjection", "phrase", "sentence", "expression", "unknown"
}
VALID_ITEM_TYPE = {"word", "phrase", "sentence", "expression"}
VALID_NOTE_TYPE = {
    "etymology", "hanja_origin", "loanword", "usage",
    "grammar", "pronunciation", "variant", "memo"
}
VALID_RELATION_TYPE = {
    "synonym", "antonym", "derived", "related",
    "honorific", "base_form", "conjugation"
}
KOREAN_RE = re.compile(r'[\uAC00-\uD7A3\u1100-\u11FF\u3130-\u318F]')


def has_korean(text):
    return bool(KOREAN_RE.search(text))


def parse_pos(raw):
    if not raw.strip():
        return ["unknown"]
    parts = [p.strip() for p in raw.split(",")]
    return [p if p in VALID_POS else "unknown" for p in parts] or ["unknown"]


def parse_notes(raw):
    if not raw.strip():
        return []
    notes = []
    for item in raw.split(";;"):
        item = item.strip()
        if not item:
            continue
        if ":" in item:
            ntype, _, ntext = item.partition(":")
            ntype = ntype.strip()
            ntext = ntext.strip()
            if ntype not in VALID_NOTE_TYPE:
                ntype = "memo"
        else:
            ntype, ntext = "memo", item
        notes.append({"type": ntype, "text": ntext})
    return notes


def parse_relations(raw):
    if not raw.strip():
        return []
    relations = []
    for item in raw.split(";;"):
        item = item.strip()
        if not item:
            continue
        parts = item.split(":")
        rtype  = parts[0].strip() if len(parts) > 0 else "related"
        rtext  = parts[1].strip() if len(parts) > 1 else ""
        rgloss = parts[2].strip() if len(parts) > 2 else ""
        if rtype not in VALID_RELATION_TYPE:
            rtype = "related"
        relations.append({"relation_type": rtype, "text": rtext, "gloss": rgloss})
    return relations


def parse_examples(ko_raw, zh_raw):
    ko_list = [e.strip() for e in ko_raw.split(";;") if e.strip()]
    zh_list = [e.strip() for e in zh_raw.split(";;") if e.strip()]
    examples = []
    for i, ko in enumerate(ko_list):
        zh = zh_list[i] if i < len(zh_list) else ""
        examples.append({"ko": ko, "zh-CN": zh})
    return examples


def build_senses(gloss_raw, ex_ko, ex_zh, notes_raw, relations_raw):
    gloss_list = [g.strip() for g in gloss_raw.split(";;") if g.strip()]
    if not gloss_list:
        gloss_list = [""]
    notes     = parse_notes(notes_raw)
    relations = parse_relations(relations_raw)
    examples  = parse_examples(ex_ko, ex_zh)
    senses = []
    for i, gloss in enumerate(gloss_list):
        senses.append({
            "sense_no": i + 1,
            "glosses": [{"lang": "zh-CN", "text": gloss, "is_primary": True}],
            "examples":  examples  if i == 0 else [],
            "notes":     notes     if i == 0 else [],
            "relations": relations if i == 0 else []
        })
    return senses


# 严重缺失 = 必须跳过该行的条件
def is_fatal(row):
    fatal_reasons = []
    unit_no = row.get("unit_no", "").strip()
    if not unit_no:
        fatal_reasons.append("unit_no is empty")
    else:
        try:
            int(unit_no)
        except ValueError:
            fatal_reasons.append(f"unit_no not integer: '{unit_no}'")

    headword = row.get("headword", "").strip()
    if not headword:
        fatal_reasons.append("headword is empty")

    gloss = row.get("gloss", "").strip()
    if not gloss:
        fatal_reasons.append("gloss is empty")

    return fatal_reasons


def assemble(csv_path, sector_id, title, level, description=""):
    log_entries   = []   # 所有问题记录
    skipped_rows  = []   # 被跳过的行
    warnings      = []   # 非致命警告

    # 尝试编码列表，依次回退
    encodings_to_try = ["utf-8-sig", "utf-8", "gbk", "utf-16", "latin-1"]
    rows = []
    used_encoding = None

    for enc in encodings_to_try:
        try:
            with open(csv_path, encoding=enc) as f:
                reader = csv.DictReader(f)
                rows = [(lineno, row) for lineno, row in enumerate(reader, start=2)]
            used_encoding = enc
            break
        except (UnicodeDecodeError, Exception):
            continue

    if not rows:
        msg = "ERROR: Cannot decode CSV with any known encoding (utf-8-sig / gbk / utf-16 / latin-1)"
        log_entries.append(msg)
        return None, log_entries

    log_entries.append(f"File encoding detected: {used_encoding}")
    log_entries.append(f"Total rows read: {len(rows)}")
    log_entries.append("")

    # 构建 units（只用非致命行）
    unit_map = {}
    for lineno, row in rows:
        reasons = is_fatal(row)
        if reasons:
            continue
        raw = row.get("unit_no", "").strip()
        unit_no = int(raw)
        if unit_no not in unit_map:
            unit_map[unit_no] = {
                "unit_id":  f"u{unit_no:03d}",
                "unit_no":  unit_no,
                "title":    row.get("unit_title", "").strip() or f"Unit {unit_no}",
                "subtitle": "",
                "order":    unit_no
            }

    units = [unit_map[k] for k in sorted(unit_map)]

    items         = []
    seen_ids      = set()
    order_counter = defaultdict(int)

    for lineno, row in rows:
        # 检查致命错误
        fatal_reasons = is_fatal(row)
        if fatal_reasons:
            reason_str = " | ".join(fatal_reasons)
            headword_hint = row.get("headword", "").strip() or "(empty)"
            msg = f"[SKIP] CSV line {lineno} | headword='{headword_hint}' | reason: {reason_str}"
            log_entries.append(msg)
            skipped_rows.append(lineno)
            continue

        unit_no = int(row["unit_no"].strip())
        unit_id = f"u{unit_no:03d}"
        order_counter[unit_no] += 1

        raw_order = row.get("order", "").strip()
        if raw_order:
            try:
                order_in_unit = int(raw_order)
            except ValueError:
                order_in_unit = order_counter[unit_no]
                msg = f"[WARN]  CSV line {lineno} | headword='{row['headword'].strip()}' | order parse failed, auto-set to {order_in_unit}"
                log_entries.append(msg)
                warnings.append(msg)
        else:
            order_in_unit = order_counter[unit_no]

        item_id = f"{unit_id}_{order_in_unit:04d}"

        if item_id in seen_ids:
            msg = f"[WARN]  CSV line {lineno} | headword='{row['headword'].strip()}' | duplicate item_id={item_id}, order may be wrong"
            log_entries.append(msg)
            warnings.append(msg)
        seen_ids.add(item_id)

        item_type = row.get("item_type", "word").strip().lower()
        if item_type not in VALID_ITEM_TYPE:
            msg = f"[WARN]  CSV line {lineno} | headword='{row['headword'].strip()}' | invalid item_type='{item_type}', set to 'word'"
            log_entries.append(msg)
            warnings.append(msg)
            item_type = "word"

        headword = row.get("headword", "").strip()
        if not has_korean(headword):
            msg = f"[WARN]  CSV line {lineno} | headword='{headword}' | no Korean characters detected"
            log_entries.append(msg)
            warnings.append(msg)

        item = {
            "item_id":         item_id,
            "unit_id":         unit_id,
            "order_in_unit":   order_in_unit,
            "item_type":       item_type,
            "headword":        headword,
            "display_text":    headword,
            "normalized_text": headword,
            "pos":             parse_pos(row.get("pos", "")),
            "senses":          build_senses(
                                   row.get("gloss", ""),
                                   row.get("example_ko", ""),
                                   row.get("example_zh", ""),
                                   row.get("notes", ""),
                                   row.get("relations", "")
                               ),
            "book_notes":      [],
            "search_forms":    [headword] if headword else [],
            "tags":            [],
            "extra":           {}
        }
        items.append(item)

    output = {
        "schema_version": "1.0",
        "sector": {
            "sector_id":   sector_id,
            "title":       title,
            "lang":        "ko",
            "base_lang":   "zh-CN",
            "level":       level,
            "description": description
        },
        "units": units,
        "items": items
    }

    try:
        json.loads(json.dumps(output, ensure_ascii=False))
    except Exception as e:
        log_entries.append(f"[ERROR] JSON serialization failed: {e}")
        return None, log_entries

    return output, log_entries


def write_log(log_path, title, csv_path, result, log_entries, skipped_count, warn_count):
    with open(log_path, "w", encoding="utf-8") as f:
        f.write(f"{'='*60}\n")
        f.write(f"  Log generated : {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
        f.write(f"  Book title    : {title}\n")
        f.write(f"  CSV source    : {csv_path}\n")
        if result:
            f.write(f"  Units written : {len(result['units'])}\n")
            f.write(f"  Items written : {len(result['items'])}\n")
        f.write(f"  Rows skipped  : {skipped_count}\n")
        f.write(f"  Warnings      : {warn_count}\n")
        f.write(f"{'='*60}\n\n")
        for entry in log_entries:
            f.write(entry + "\n")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("input")
    parser.add_argument("--sector-id", required=True)
    parser.add_argument("--title", required=True)
    parser.add_argument("--level", default="beginner",
        choices=["beginner", "intermediate", "advanced", "mixed"])
    parser.add_argument("--description", default="")
    parser.add_argument("--output", default=None)
    parser.add_argument("--log", default=None,
        help="log file path (default: same name as output with .log extension)")
    args = parser.parse_args()

    out_path = args.output or args.input.rsplit(".", 1)[0] + ".json"
    log_path = args.log   or out_path.rsplit(".", 1)[0] + ".log"

    result, log_entries = assemble(
        args.input, args.sector_id, args.title,
        args.level, args.description
    )

    skipped_count = sum(1 for e in log_entries if e.startswith("[SKIP]"))
    warn_count    = sum(1 for e in log_entries if e.startswith("[WARN]"))

    # 控制台摘要
    print(f"\n{'='*55}")
    print(f"  {args.title}")
    if result:
        print(f"  items: {len(result['items'])}  |  units: {len(result['units'])}")
    print(f"  skipped rows : {skipped_count}")
    print(f"  warnings     : {warn_count}")
    print(f"{'='*55}")

    if skipped_count:
        print(f"\n[SKIP] rows dropped (see log for details):")
        for entry in log_entries:
            if entry.startswith("[SKIP]"):
                print(f"   {entry}")

    if warn_count:
        print(f"\n[WARN] non-fatal issues:")
        for entry in log_entries:
            if entry.startswith("[WARN]"):
                print(f"   {entry}")

    write_log(log_path, args.title, args.input, result, log_entries, skipped_count, warn_count)
    print(f"\n  Log -> {log_path}")

    if result is None:
        print("\nAborted. Check log for details.")
        sys.exit(1)

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
    print(f"  JSON -> {out_path}")
    print(f"{'='*55}\n")


if __name__ == "__main__":
    main()