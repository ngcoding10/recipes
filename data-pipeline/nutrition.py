"""Real nutrition facts for every product on the Products page.

    python3 data-pipeline/nutrition.py <folder with the unzipped USDA FoodData Central "Branded" CSV files>

Reads branded_food.csv and food_nutrient.csv, joins them to the product shards by barcode and writes
public/data/n/<shard>.json: one entry per product, in the same order as public/data/p/<shard>.json:
[kcal, saturated fat g, sugar g, sodium mg, fibre g, protein g, serving size, 1 if ml, total fat g] per 100 g or
100 ml, or 0 when the label data is missing or impossible. Run `npm run build:products` afterwards.
"""
import glob, json, os, sys
import duckdb

SRC = sys.argv[1]; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
c = duckdb.connect()
c.execute(f"""create table b as select ltrim(gtin_upc,'0') upc, max_by(fdc_id, (available_date, fdc_id::bigint)) fdc_id,
  max_by(serving_size, (available_date, fdc_id::bigint)) ss, max_by(lower(serving_size_unit), (available_date, fdc_id::bigint)) su
  from read_csv('{SRC}/branded_food.csv',all_varchar=true,quote='"',escape='"',header=true) where length(gtin_upc)>=8 and coalesce(ingredients,'')<>'' group by 1""")
IDS = {'kcal': ['1008'], 'sat': ['1258'], 'sug': ['2000', '1063'], 'na': ['1093'], 'fib': ['1079'], 'pro': ['1003'], 'fat': ['1004'], 'carb': ['1005']}
c.execute(f"""create table n as select fdc_id, {', '.join(f"max(amount::double) filter (nutrient_id in ({','.join(repr(i) for i in v)})) {k}" for k, v in IDS.items())}
  from read_csv('{SRC}/food_nutrient.csv',all_varchar=true,header=true) semi join b using(fdc_id) group by 1""")
D = {r[0]: r[1:] for r in c.execute('select upc, kcal, sat, sug, na, fib, pro, fat, carb, ss, su from b join n using(fdc_id)').fetchall()}


def facts(r):
    kcal, sat, sug, na, fib, pro, fat, carb, ss, su = r
    if sat is None and fat == 0: sat = 0
    if sug is None and carb == 0: sug = 0
    if None in (kcal, sat, sug, na): return 0
    fib, pro = fib or 0, pro or 0                    # only ever add points, so a gap counts as none
    if min(kcal, sat, sug, na, fib, pro) < 0 or kcal > 930 or sat + sug + fib + pro > 105 or na > 45000: return 0
    try: size = float(ss)
    except (TypeError, ValueError): size = 0
    ok = su in ('g', 'grm', 'gm', 'ml', 'mlt') and 0 < size < 2000
    num = lambda x, d=1: int(round(x, d)) if round(x, d) == int(round(x, d)) else round(x, d)
    return [num(kcal, 0), num(sat), num(sug), num(na, 0), num(fib), num(pro), num(size) if ok else 0, 1 if su in ('ml', 'mlt') else 0, num(fat or 0)]


os.makedirs(f'{ROOT}/public/data/n', exist_ok=True); total = have = 0
for f in glob.glob(f'{ROOT}/public/data/p/*.json'):
    out = [facts(D[p[1].lstrip('0')]) if p[1].lstrip('0') in D else 0 for p in json.load(open(f))['p']]
    total += len(out); have += sum(1 for x in out if x)
    json.dump(out, open(f'{ROOT}/public/data/n/{os.path.basename(f)}', 'w'), separators=(',', ':'))
print(f'{have:,} of {total:,} products have usable nutrition facts ({100 * have / total:.1f}%)')
