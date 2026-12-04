{
    "name": "Highlight Form Fields",
    "summary": "Visible borders on every editable form field, with focus ring, required (mandatory) field marker and invalid field highlight. RTL and dark mode.",
    "description": """
Highlight Form Fields makes every editable field of an Odoo form view visible
at rest: text, numbers, monetary, dates, many2one, tags, selection and HTML.
Required (mandatory) fields get a marker, invalid fields turn red after a
failed save, and the focused field gets a ring. Arabic / RTL and dark mode
supported. Pure SCSS: no Python models, no data, nothing to configure.
""",
    "version": "19.0.1.1.0",
    "category": "Productivity",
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
    "support": "abdelrahman.ashraf.engineer@gmail.com",
    # First image is the App Store cover; the others are used on the page.
    "images": [
        "static/description/banner.png",
        "static/description/screenshot_before.png",
        "static/description/screenshot_after.png",
        "static/description/screenshot_states.png",
        "static/description/screenshot_rtl.png",
        "static/description/screenshot_mobile_before.png",
        "static/description/screenshot_mobile.png",
    ],
    "installable": True,
    "application": False,
    "price": 0,
    "currency": "EUR",
}
