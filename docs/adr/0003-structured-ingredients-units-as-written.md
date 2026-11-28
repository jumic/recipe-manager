# Ingredients are split into fields; units are kept as written

Each Ingredient is stored as amount (number, optional upper bound for ranges), unit, name and remark rather than one text line, so that Scaling and ingredient search work. Units are stored verbatim in the Recipe Language ("EL", "Prise", "Bund") and are **not** normalised to a fixed unit list.

Normalising would allow translated units and unit conversion, but contradicts the rule that Recipes stay in the language they were written in, and German kitchen units ("Prise", "Bund", "Becher") have no clean mapping. Scaling only multiplies amounts, which does not need known units.
