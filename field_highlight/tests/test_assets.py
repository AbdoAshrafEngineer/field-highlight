import re
import shutil

from odoo.tests import TransactionCase, tagged

LIGHT_BORDER = "rgba(148, 163, 184, 0.51)"
DARK_BORDER = "rgba(71, 85, 105, 0.85)"


@tagged("post_install", "-at_install")
class TestFieldHighlightAssets(TransactionCase):
    """The SCSS compiles in every bundle Odoo serves and lands where expected."""

    def _compile(self, bundle_name, rtl=False):
        bundle = self.env["ir.qweb"]._get_asset_bundle(
            bundle_name, js=False, rtl=rtl, debug_assets=True,
        )
        css = bundle.preprocess_css()
        self.assertFalse(bundle.css_errors, f"SCSS errors in {bundle_name}: {bundle.css_errors}")
        return css

    def test_backend_bundle(self):
        css = self._compile("web.assets_web")
        self.assertIn("--fh-border-width", css)
        self.assertIn(LIGHT_BORDER, css)
        self.assertNotIn(DARK_BORDER, css, "Dark palette must not leak into the light bundle")
        # Hover cannot be emulated by the test browser: check the rule exists.
        self.assertIn(":hover:not(:focus-within)", css)
        self.assertIn("border-color: var(--fh-hover-color)", css)
        self.assertIn("border-left-width: var(--fh-required-width)", css)

    def test_rtl_bundle(self):
        """rtlcss must move the required marker to the right side."""
        if not shutil.which("rtlcss"):
            self.skipTest("rtlcss is not installed: Odoo cannot build RTL assets")
        bundle = self.env["ir.qweb"]._get_asset_bundle(
            "web.assets_web", js=False, rtl=True, debug_assets=True,
        )
        css = bundle.preprocess_css()
        self.assertFalse(bundle.css_errors)
        self.assertIn("border-right-width: var(--fh-required-width)", css)
        self.assertNotIn("border-left-width: var(--fh-required-width)", css)

    def test_dark_bundle(self):
        css = self._compile("web.assets_web_dark")
        self.assertIn(DARK_BORDER, css)
        self.assertGreater(
            css.rfind(DARK_BORDER), css.rfind(LIGHT_BORDER),
            "Dark variables must come after the light ones to override them",
        )

    def test_no_important(self):
        """The module must not fight core rules with !important."""
        for bundle_name in ("web.assets_web", "web.assets_web_dark"):
            files, _ = self.env["ir.qweb"]._get_asset_content(
                bundle_name, self.env["ir.asset"]._get_asset_params(),
            )
            own = [f for f in files if f["url"].startswith("/field_highlight/")]
            self.assertTrue(own, f"field_highlight files missing from {bundle_name}")
            for asset in own:
                with open(asset["filename"], encoding="utf-8") as scss:
                    code = re.sub(r"//[^\n]*|/\*.*?\*/", "", scss.read(), flags=re.S)
                self.assertNotIn("!important", code, asset["url"])

    def test_module_description_renders(self):
        module = self.env["ir.module.module"].search([("name", "=", "field_highlight")])
        self.assertTrue(module.description_html, "index.html must survive the HTML sanitizer")
        self.assertIn("Highlight Form Fields", module.description_html)
