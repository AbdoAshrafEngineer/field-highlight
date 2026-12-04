import shutil
from unittest.mock import patch

from odoo.tests import HttpCase, tagged

PARTNER_FORM = """
<form>
    <sheet>
        <group>
            <group>
                <field name="name" required="1"/>
                <field name="function"/>
                <field name="parent_id"/>
                <field name="category_id" widget="many2many_tags"/>
                <field name="partner_latitude" widget="monetary"/>
                <field name="partner_longitude" widget="monetary" required="1"/>
            </group>
            <group>
                <field name="street" widget="text"/>
                <field name="email" widget="email"/>
                <field name="website" widget="url"/>
                <field name="lang"/>
                <field name="type" widget="radio"/>
                <field name="employee"/>
                <field name="ref" readonly="1"/>
            </group>
        </group>
        <field name="comment"/>
        <field name="child_ids">
            <list editable="bottom">
                <field name="name"/>
                <field name="email"/>
            </list>
        </field>
    </sheet>
</form>
"""

RATE_FORM = """
<form>
    <sheet>
        <group>
            <field name="name"/>
            <field name="rate"/>
            <field name="currency_id"/>
        </group>
    </sheet>
</form>
"""


class FieldHighlightTourCase(HttpCase):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        # Tours assume an English (LTR) admin; RTL is switched on per test.
        cls.env.ref("base.user_admin").lang = "en_US"
        cls.env["res.partner.category"].create({"name": "FH Tag"})
        # A default value makes the readonly field render (empty ones are hidden).
        cls.partner_action = cls._form_action("res.partner", PARTNER_FORM, {"default_ref": "FH-REF-001"})
        cls.rate_action = cls._form_action("res.currency.rate", RATE_FORM)

    @classmethod
    def _form_action(cls, model, arch, context=None):
        view = cls.env["ir.ui.view"].create({
            "name": f"field_highlight test {model}",
            "model": model,
            "type": "form",
            "arch": arch,
        })
        return cls.env["ir.actions.act_window"].create({
            "name": f"FH {model}",
            "res_model": model,
            "view_mode": "form",
            "view_id": view.id,
            "context": repr(context or {}),
        })

    def _new_record_url(self, action):
        return f"/odoo/action-{action.id}/new"


@tagged("post_install", "-at_install")
class TestFieldHighlightDesktop(FieldHighlightTourCase):

    def test_desktop_ltr(self):
        self.start_tour(self._new_record_url(self.partner_action), "field_highlight_desktop_ltr", login="admin")

    def test_desktop_rtl(self):
        # Odoo only serves an RTL web client when rtlcss is installed on the
        # server (it converts the CSS bundle); without it the UI stays LTR.
        if not shutil.which("rtlcss"):
            self.skipTest("rtlcss is not installed: Odoo cannot serve RTL assets")
        self.env["res.lang"]._activate_lang("ar_001")
        self.env.ref("base.user_admin").lang = "ar_001"
        self.start_tour(self._new_record_url(self.partner_action), "field_highlight_desktop_rtl", login="admin")

    def test_date_fields(self):
        self.start_tour(self._new_record_url(self.rate_action), "field_highlight_date", login="admin")

    def test_dark_mode(self):
        # Community always serves the light scheme; Enterprise switches it per
        # user. Force the dark bundle the same way Enterprise does.
        IrHttp = self.registry["ir.http"]
        with patch.object(IrHttp, "color_scheme", lambda self: "dark", create=False):
            self.start_tour(self._new_record_url(self.partner_action), "field_highlight_dark", login="admin")


@tagged("post_install", "-at_install")
class TestFieldHighlightMobile(FieldHighlightTourCase):
    browser_size = "375x667"
    touch_enabled = True

    def test_mobile_m3_boxes(self):
        self.start_tour(self._new_record_url(self.partner_action), "field_highlight_mobile", login="admin")
