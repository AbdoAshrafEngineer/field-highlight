{
    "name": "Field Highlight",
    "summary": "Global UI enhancement providing clear field visibility and focus across all Odoo form views.",
    "description": """
Makes every editable field of a form view visible at rest, with clear hover,
focus, required (RTL aware) and invalid states, in light and dark mode.
Pure SCSS: no Python models, no data, nothing to configure.
""",
    "version": "20.0.1.0.0",
    "category": "User Interface",
    "author": "Abdelrahman Ashraf",
    "website": "https://www.linkedin.com/in/abdelrahman-ashraf-ahmed-ahmed/",
    "license": "LGPL-3",
    "depends": ["web"],
    "assets": {
        "web.assets_backend": [
            "field_highlight/static/src/scss/field_highlight.scss",
        ],
        "web.assets_web_dark": [
            "field_highlight/static/src/scss/field_highlight.dark.scss",
        ],
        "web.assets_tests": [
            "field_highlight/static/tests/tours/**/*",
        ],
    },
    "images": ["static/description/icon.png"],
    "installable": True,
    "application": False,
    "price": 0,
    "currency": "EUR",
}
