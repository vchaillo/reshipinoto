"""Aggregate Open Prices (Open Food Facts, ODbL) without publishing receipts."""
import json
import sys
import datetime
import duckdb

# Keys match the ingredient ledger. Values are OFF tags per kg or litre.
tags = {
    'potato':'potatoes', 'onion':'onions', 'carrot':'carrots', 'tomato':'tomatoes',
    'pepper':'bell-peppers', 'garlic':'garlic', 'zucchini':'zucchini', 'leek':'leeks',
    'apple':'apples', 'pear':'pears', 'banana':'bananas', 'lemon':'lemons',
    'mushroom':'common-mushrooms','spinach':'spinach','cabbage':'white-cabbages',
    'butter':'butters', 'flour':'wheat-flours', 'sugar':'white-sugars',
    'milk':'semi-skimmed-milks', 'cream':'dairy-creams', 'olive':'olive-oils',
    'oil':'sunflower-oils', 'chocolate':'dark-chocolates', 'pasta':'spaghetti',
    'parmesan':'parmigiano-reggiano', 'emmental':'emmentals', 'comte':'comte',
    'feta':'fetas', 'cheddar':'cheddars', 'mozzarella':'mozzarellas',
    'ham':'cooked-hams', 'bacon':'lardons', 'mince':'ground-beef',
    'chicken':'chicken-breasts', 'chorizo':'chorizos', 'cod':'cod-fillets',
    'walnuts':'shelled-walnuts', 'hazelnuts':'hazelnuts', 'almond':'almond-meals',
    'honey':'honeys','mustard':'mustards','semolina':'wheat-semolinas',
    'rice':'risotto-rices','chickpeas':'canned-chickpeas','yogurt':'plain-yogurts'
}
db = duckdb.connect()
db.execute("SET threads=3")
db.execute("SET memory_limit='4GB'")
db.read_parquet(sys.argv[1]).create_view('prices')
rows = db.execute("""
WITH raw AS (
 SELECT location_id, date, coalesce(lower(price_per), CASE WHEN type='PRODUCT' THEN 'unit' END) AS basis, price::DOUBLE AS amount,
        lower(product_product_quantity_unit) AS unit, product_product_quantity AS qty,
        CASE WHEN category_tag IS NOT NULL THEN [category_tag] ELSE product_categories_tags END AS tags
 FROM prices
 WHERE lower(location_osm_address_country_code)='fr' AND currency='EUR'
 AND NOT coalesce(price_is_discounted,false) AND duplicate_of IS NULL
 AND date BETWEEN current_date - INTERVAL 180 DAY AND current_date
), normalized AS (
 SELECT location_id, date, unnest(tags) AS tag,
 CASE WHEN basis IN ('kilogram','kg','liter','litre') THEN amount
 WHEN basis='unit' AND unit IN ('g','ml') AND qty BETWEEN 50 AND 10000
 THEN amount*1000/qty END AS cost
 FROM raw
), daily AS (
 SELECT tag, location_id, date, median(cost) AS cost FROM normalized
 WHERE cost BETWEEN 0.25 AND 100 AND tag IN (SELECT unnest(?))
 GROUP BY ALL
)
SELECT tag, round(median(cost),2), count(*) FROM daily GROUP BY tag
HAVING count(*)>=5 AND count(DISTINCT location_id)>=3
""", [['en:'+tag for tag in tags.values()]]).fetchall()
lookup = {'en:'+v:k for k,v in tags.items()}
values = {lookup[tag]: price for tag,price,count in rows}
if len(values) < 3:
    raise ValueError("Insufficient data, preserving the previous snapshot")
print('export const market = '+json.dumps({'date':datetime.date.today().isoformat(),
      'prices':values}, sort_keys=True, indent=2)+';')
