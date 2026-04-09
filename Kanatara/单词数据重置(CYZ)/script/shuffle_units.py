#!/usr/bin/env python3
"""
shuffle_units.py
把 JSON 词书里每个 unit 内的单词顺序打乱，order_in_unit 同步重新编号。

用法：
  python shuffle_units.py input.json
  python shuffle_units.py input.json --output shuffled.json
  python shuffle_units.py input.json --seed 42      # 固定随机种子，结果可复现
"""

import json
import random
import argparse
import sys


def shuffle_json(data: dict, seed=None) -> dict:
    if seed is not None:
        random.seed(seed)

    # 按 unit_id 分组
    unit_buckets: dict = {}
    for item in data["items"]:
        uid = item["unit_id"]
        unit_buckets.setdefault(uid, []).append(item)

    new_items = []
    for uid, bucket in unit_buckets.items():
        random.shuffle(bucket)
        # order_in_unit 重新从 1 编号
        for new_order, item in enumerate(bucket, start=1):
            item = dict(item)                        # 浅拷贝，不改原数据
            item["order_in_unit"] = new_order
            item["item_id"] = f"{uid}_{new_order:04d}"
            new_items.append(item)

    result = dict(data)
    result["items"] = new_items
    return result


def main():
    parser = argparse.ArgumentParser(
        description="Shuffle items within each unit of a Korean vocab JSON"
    )
    parser.add_argument("input",  help="输入 JSON 路径")
    parser.add_argument("--output", default=None, help="输出路径（默认覆盖原文件）")
    parser.add_argument("--seed",   default=None, type=int,
                        help="随机种子，相同种子每次结果一致（不填则完全随机）")
    args = parser.parse_args()

    out_path = args.output or args.input

    try:
        with open(args.input, encoding="utf-8") as f:
            data = json.load(f)
    except FileNotFoundError:
        print(f"ERROR: file not found -> {args.input}")
        sys.exit(1)
    except json.JSONDecodeError as e:
        print(f"ERROR: invalid JSON -> {e}")
        sys.exit(1)

    original_count = len(data.get("items", []))
    result = shuffle_json(data, seed=args.seed)

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)

    seed_info = f"seed={args.seed}" if args.seed is not None else "random"
    print(f"OK | {original_count} items shuffled ({seed_info}) -> {out_path}")


if __name__ == "__main__":
    main()
