# Recipe Manager

A private, ad-free home for a household's cooking recipes: entered by hand or imported from recipe websites, and kept in the language they were written in.

## Language

### People and collection

**Collection**:
The single shared set of all Recipes in the household. Every Member sees and can change every Recipe in it.
_Avoid_: Cookbook, library, my recipes

**Member**:
A person who can sign in and use the Collection. Members are added by hand; there is no self-registration.
_Avoid_: User, account, owner

### Recipe

**Recipe**:
A dish described by its Ingredient Groups and Steps, plus Servings, times, Tags, a Note and an optional image.
_Avoid_: Dish, entry, post

**Ingredient**:
One line of a Recipe's ingredient list, split into an optional amount, an optional unit, a name and an optional remark (e.g. amount `500`, unit `g`, name `Hackfleisch`, remark `gemischt`). The amount may be a range ("1–2"); the unit is kept exactly as written in the Recipe Language ("EL", "Prise", "Bund").
_Avoid_: Item, component

**Ingredient Group**:
An ordered list of Ingredients with an optional heading (e.g. "zum Überbacken"). Every Recipe has at least one; a single group without a heading is the common case.
_Avoid_: Section, block

**Step**:
One numbered instruction in a Recipe's preparation.
_Avoid_: Instruction, direction, method

**Servings**:
The number of portions the Recipe's Ingredient amounts are written for.
_Avoid_: Yield, portions count

**Prep Time**:
The time spent getting a Recipe's Ingredients ready before the cooking starts.
_Avoid_: Preparation, active time

**Cook Time**:
The time a Recipe spends cooking or baking.
_Avoid_: Baking time

**Total Time**:
The time a Recipe takes from start to finish. When the Recipe gives none, it is the Prep Time plus the Cook Time.
_Avoid_: Duration

**Scaling**:
Showing a Recipe's Ingredient amounts recalculated for a different number of Servings, without changing the Recipe itself.
_Avoid_: Converting, resizing

**Tag**:
A free-form label Members attach to Recipes to group and find them (e.g. "vegetarisch", "Kürbis").
_Avoid_: Category, keyword

**Note**:
The Members' own remarks on a Recipe, never taken from the source.
_Avoid_: Comment, description

**Recipe Language**:
The language a Recipe is written in. A Recipe is never translated; the Recipe Language only describes it.
_Avoid_: Locale

**UI Language**:
The language of the application's own labels and messages (English or German), independent of any Recipe Language.
_Avoid_: Locale, language setting

### Getting recipes in

**Import**:
Creating a pre-filled, unsaved Recipe from a web page's URL, which a Member reviews and then saves or discards.
_Avoid_: Scrape, crawl, fetch

**Source URL**:
The web address a Recipe was Imported from or is based on.
_Avoid_: Link, origin, reference

**Cooking Mode**:
A distraction-free view of one Recipe for use while cooking, with large text and the screen kept on.
_Avoid_: Kitchen view, presentation mode
