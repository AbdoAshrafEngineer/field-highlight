import { registry } from "@web/core/registry";

/**
 * Field Highlight UI tours.
 *
 * Each step checks real computed styles in the running web client, so the
 * tests fail if Odoo changes the markup our selectors rely on.
 */

const FRAME = "3px";
const REQUIRED = "5px";
const CHECK = "2px";
const NONE = "0px";

const style = (el, prop) => getComputedStyle(el).getPropertyValue(prop).trim();
const formView = () => document.querySelector(".o_form_view");
const fhVar = (name) => style(formView(), name);
const settle = () => new Promise((resolve) => setTimeout(resolve, 300));

/** Normalize any CSS color to the browser's computed `rgb[a](...)` form. */
function color(value) {
    const probe = document.createElement("span");
    probe.style.color = value;
    document.body.append(probe);
    const result = getComputedStyle(probe).color;
    probe.remove();
    return result;
}

function assertEqual(actual, expected, what) {
    if (actual !== expected) {
        throw new Error(`${what}: expected "${expected}", got "${actual}"`);
    }
}

function find(selector, root = document) {
    const el = root.querySelector(selector);
    if (!el) {
        throw new Error(`Element not found: ${selector}`);
    }
    return el;
}

/** Physical side where the required marker must be, for the given direction. */
const startSide = (dir) => (dir === "rtl" ? "right" : "left");
const endSide = (dir) => (dir === "rtl" ? "left" : "right");

function assertFrame(
    el,
    what,
    { start = FRAME, dir = "ltr", borderColor = "--fh-border-color" } = {}
) {
    assertEqual(style(el, "border-top-width"), FRAME, `${what} top width`);
    assertEqual(style(el, "border-bottom-width"), FRAME, `${what} bottom width`);
    assertEqual(style(el, `border-${endSide(dir)}-width`), FRAME, `${what} end width`);
    assertEqual(style(el, `border-${startSide(dir)}-width`), start, `${what} start width`);
    assertEqual(style(el, "border-top-style"), "solid", `${what} style`);
    assertEqual(style(el, "border-top-left-radius"), "8px", `${what} radius`);
    assertEqual(style(el, "border-top-color"), color(fhVar(borderColor)), `${what} color`);
}

function assertNoFrame(el, what) {
    assertEqual(style(el, "border-top-width"), NONE, `${what} top width`);
    assertEqual(style(el, "border-left-width"), NONE, `${what} left width`);
    assertEqual(style(el, "border-right-width"), NONE, `${what} right width`);
}

function field(name) {
    return find(`.o_form_view .o_field_widget[name="${name}"]`);
}

/** Steps shared by the LTR and RTL desktop tours. */
function desktopSteps(dir) {
    return [
        {
            content: "Form view is loaded in the expected direction",
            trigger: '.o_form_view .o_field_widget[name="function"] input',
            async run() {
                assertEqual(style(this.anchor, "direction"), dir, "text direction");
                // A new record autofocuses its first field: start from rest.
                document.activeElement?.blur();
                await settle();
            },
        },
        {
            content: "Char field is framed on every side",
            trigger: '.o_field_widget[name="function"] input.o_input',
            run() {
                assertFrame(this.anchor, "char", { dir });
            },
        },
        {
            content: "Required field gets the marker on the start side",
            trigger: '.o_field_widget[name="name"].o_required_modifier input.o_input',
            run() {
                assertFrame(this.anchor, "required char", { dir, start: REQUIRED });
                assertEqual(
                    style(this.anchor, `border-${startSide(dir)}-color`),
                    color(fhVar("--fh-required-color")),
                    "required marker color"
                );
            },
        },
        {
            content: "Many2one input is framed",
            trigger: '.o_field_widget[name="parent_id"] input.o-autocomplete--input',
            run() {
                assertFrame(this.anchor, "many2one", { dir });
            },
        },
        {
            content: "Many2many tags: container framed, inner autocomplete not",
            trigger: '.o_field_widget[name="category_id"] .o_field_tags.o_input',
            run() {
                assertFrame(this.anchor, "tags container", { dir });
                assertNoFrame(find("input", this.anchor), "tags inner input");
            },
        },
        {
            content: "Monetary: wrapper framed, input and ghost value not",
            trigger: '.o_field_widget[name="partner_latitude"].o_field_monetary > .d-inline-flex',
            run() {
                assertFrame(this.anchor, "monetary wrapper", { dir });
                assertNoFrame(find("input.o_input", this.anchor), "monetary input");
                assertNoFrame(find(".o_input.position-absolute", this.anchor), "monetary ghost");
            },
        },
        {
            content: "Required monetary: marker on the wrapper",
            trigger:
                '.o_field_widget[name="partner_longitude"].o_required_modifier > .d-inline-flex',
            run() {
                assertFrame(this.anchor, "required monetary", { dir, start: REQUIRED });
                assertNoFrame(find("input.o_input", this.anchor), "required monetary input");
            },
        },
        {
            content: "Textarea, email, url and selection inputs are framed",
            trigger: '.o_field_widget[name="street"] textarea.o_input',
            run() {
                assertFrame(this.anchor, "textarea", { dir });
                assertFrame(find(".o_input", field("email")), "email", { dir });
                assertFrame(find(".o_input", field("website")), "url", { dir });
                assertFrame(find(".o_input", field("lang")), "selection", { dir });
            },
        },
        {
            content: "Unchecked checkbox and radio get a visible border",
            trigger: '.o_field_widget[name="employee"] .form-check-input:not(:checked)',
            run() {
                const radio = find(".form-check-input:not(:checked)", field("type"));
                for (const el of [this.anchor, radio]) {
                    assertEqual(style(el, "border-top-width"), CHECK, "check border width");
                    assertEqual(
                        style(el, "border-top-color"),
                        color(fhVar("--fh-border-color")),
                        "check border color"
                    );
                }
            },
        },
        {
            content: "Checked checkbox uses the accent color",
            trigger: '.o_field_widget[name="employee"] .form-check-input',
            async run() {
                this.anchor.click();
                await settle();
                assertEqual(this.anchor.checked, true, "checkbox state");
                assertEqual(
                    style(this.anchor, "background-color"),
                    color(fhVar("--fh-hover-color")),
                    "checked background"
                );
            },
        },
        {
            content: "Readonly field is left untouched",
            trigger: '.o_field_widget[name="ref"].o_readonly_modifier',
            run() {
                for (const el of this.anchor.querySelectorAll("*")) {
                    if (style(el, "border-top-width") === FRAME) {
                        throw new Error("Readonly field must not be framed");
                    }
                }
            },
        },
        {
            // Without html_editor, Html fields fall back to a plain widget
            // (already covered above). With it, the editor must be framed.
            content: "HTML editor is framed (when html_editor is installed)",
            trigger: '.o_field_widget[name="comment"]',
            async run() {
                if (!this.anchor.classList.contains("o_field_html")) {
                    console.info(
                        "field_highlight: html_editor not installed, editor check skipped"
                    );
                    return;
                }
                let editable;
                for (let i = 0; i < 20 && !editable; i++) {
                    editable = this.anchor.querySelector(".odoo-editor-editable");
                    if (!editable) {
                        await settle();
                    }
                }
                if (!editable) {
                    throw new Error("HTML editor did not render .odoo-editor-editable");
                }
                assertFrame(editable, "html editor", { dir });
                console.info("field_highlight: html editor frame checked");
            },
        },
        {
            content: "Focus: border and ring use the focus color",
            trigger: '.o_field_widget[name="function"] input.o_input',
            async run() {
                this.anchor.focus();
                await settle();
                assertEqual(
                    style(this.anchor, "border-top-color"),
                    color(fhVar("--fh-focus-color")),
                    "focused border"
                );
                if (!style(this.anchor, "box-shadow").includes(color(fhVar("--fh-ring-color")))) {
                    throw new Error(`focus ring missing: ${style(this.anchor, "box-shadow")}`);
                }
                this.anchor.blur();
            },
        },
        {
            content: "Focus inside a wrapper highlights the wrapper (monetary)",
            trigger: '.o_field_widget[name="partner_latitude"] > .d-inline-flex',
            async run() {
                find("input", this.anchor).focus();
                await settle();
                assertEqual(
                    style(this.anchor, "border-top-color"),
                    color(fhVar("--fh-focus-color")),
                    "focused monetary wrapper"
                );
                document.activeElement.blur();
            },
        },
        {
            content: "Focus inside the tags container highlights the container",
            trigger: '.o_field_widget[name="category_id"] .o_field_tags.o_input',
            async run() {
                find("input", this.anchor).focus();
                await settle();
                assertEqual(
                    style(this.anchor, "border-top-color"),
                    color(fhVar("--fh-focus-color")),
                    "focused tags container"
                );
                document.activeElement.blur();
                await settle();
            },
        },
        {
            content: "Save with an empty required field",
            trigger: ".o_form_button_save",
            run: "click",
        },
        {
            content: "Invalid field turns red and keeps the required width",
            trigger: '.o_field_widget[name="name"].o_field_invalid input.o_input',
            async run() {
                document.activeElement?.blur();
                await settle();
                assertEqual(
                    style(this.anchor, "border-top-color"),
                    color(fhVar("--fh-invalid-color")),
                    "invalid border"
                );
                assertEqual(
                    style(this.anchor, `border-${startSide(dir)}-width`),
                    REQUIRED,
                    "invalid required width"
                );
            },
        },
        {
            content: "Add a line in the one2many list",
            trigger: '.o_field_widget[name="child_ids"] .o_field_x2many_list_row_add button',
            run: "click",
        },
        {
            content: "Inputs inside x2many list rows are not framed",
            trigger:
                '.o_field_widget[name="child_ids"] .o_data_row .o_field_widget[name="email"] input',
            run() {
                if (style(this.anchor, "border-top-width") === FRAME) {
                    throw new Error("x2many row input must keep the compact list style");
                }
            },
        },
        {
            content: "Discard changes until the form is clean",
            trigger: ".o_form_button_cancel",
            async run() {
                // The first click may only leave the edited list row.
                for (let i = 0; i < 3 && document.querySelector(".o_form_dirty"); i++) {
                    document.querySelector(".o_form_button_cancel")?.click();
                    await settle();
                }
            },
        },
        {
            // Discarding a new record leaves the form entirely.
            content: "No dirty form is left open",
            trigger: "body:not(:has(.o_form_dirty))",
        },
    ];
}

registry.category("web_tour.tours").add("field_highlight_desktop_ltr", {
    steps: () => desktopSteps("ltr"),
});

registry.category("web_tour.tours").add("field_highlight_desktop_rtl", {
    steps: () => desktopSteps("rtl"),
});

registry.category("web_tour.tours").add("field_highlight_date", {
    steps: () => [
        {
            // In 20.0 a date with a value renders as <button class="o_input">
            // until it is clicked, then as an <input>.
            content: "Required date (button state) is framed with the marker",
            trigger: '.o_form_view .o_field_widget[name="name"].o_required_modifier button.o_input',
            async run() {
                document.activeElement?.blur();
                await settle();
                assertFrame(this.anchor, "date button", { start: REQUIRED });
            },
        },
        {
            content: "Float input is framed",
            trigger: '.o_field_widget[name="rate"] input.o_input',
            run() {
                assertFrame(this.anchor, "float");
            },
        },
        {
            content: "Open the date picker",
            trigger: '.o_field_widget[name="name"] button.o_input',
            run: "click",
        },
        {
            content: "Date input (editing state) is framed and focused",
            trigger: '.o_field_widget[name="name"] input.o_input:focus',
            async run() {
                await settle();
                assertFrame(this.anchor, "date input", {
                    start: REQUIRED,
                    borderColor: "--fh-focus-color",
                });
            },
        },
        {
            content: "Date picker popover inputs are not affected",
            trigger: ".o_datetime_picker",
            run() {
                for (const el of this.anchor.querySelectorAll(".o_input")) {
                    if (style(el, "border-top-width") === FRAME) {
                        throw new Error("Popover inputs must not be framed");
                    }
                }
            },
        },
    ],
});

registry.category("web_tour.tours").add("field_highlight_dark", {
    steps: () => [
        {
            content: "Dark palette is applied",
            trigger: '.o_form_view .o_field_widget[name="function"] input.o_input',
            run() {
                assertEqual(
                    fhVar("--fh-border-color"),
                    "rgba(71, 85, 105, 0.85)",
                    "dark border var"
                );
                assertEqual(fhVar("--fh-focus-color"), "#93c5fd", "dark focus var");
                assertFrame(this.anchor, "dark char");
            },
        },
    ],
});

registry.category("web_tour.tours").add("field_highlight_mobile", {
    steps: () => [
        {
            content: "Small screens keep Odoo's M3 boxes: no frame on the input",
            trigger: '.o_form_view .o_field_widget[name="function"] input.o_input',
            run() {
                assertEqual(style(this.anchor, "border-top-width"), NONE, "mobile input border");
                assertEqual(style(this.anchor, "border-left-width"), NONE, "mobile input start");
            },
        },
        {
            content: "M3 field box uses the module border color",
            trigger: '.o_form_view .o_inner_group .o_cell:has(.o_field_widget[name="function"])',
            run() {
                assertEqual(
                    style(this.anchor, "border-top-color"),
                    color(fhVar("--fh-border-color")),
                    "M3 box color"
                );
            },
        },
    ],
});
