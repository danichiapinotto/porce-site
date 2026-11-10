/* @ds-bundle: {"namespace":"AplicacaoCertaUI","components":[{"name":"Badge","sourcePath":"components/general/Badge/Badge.jsx"},{"name":"Button","sourcePath":"components/general/Button/Button.jsx"},{"name":"Card","sourcePath":"components/general/Card/Card.jsx"},{"name":"CardBody","sourcePath":"components/general/CardBody/CardBody.jsx"},{"name":"CardTitle","sourcePath":"components/general/CardTitle/CardTitle.jsx"},{"name":"Divider","sourcePath":"components/general/Divider/Divider.jsx"},{"name":"Heading","sourcePath":"components/general/Heading/Heading.jsx"},{"name":"IconTile","sourcePath":"components/general/IconTile/IconTile.jsx"},{"name":"Input","sourcePath":"components/general/Input/Input.jsx"},{"name":"Text","sourcePath":"components/general/Text/Text.jsx"}],"sourceHashes":{"components/general/Badge/Badge.jsx":"93d8bc3c483d","components/general/Badge/Badge.d.ts":"c53c0dc69ef8","components/general/Badge/Badge.prompt.md":"5c699bff4ecc","components/general/Button/Button.jsx":"ce8885f1d3dd","components/general/Button/Button.d.ts":"6fbd4d2690a3","components/general/Button/Button.prompt.md":"cedfa281ef7d","components/general/Card/Card.jsx":"926ea242c7ce","components/general/Card/Card.d.ts":"c97eb1207a61","components/general/Card/Card.prompt.md":"06145c1c72ff","components/general/CardBody/CardBody.jsx":"43ac42b7f40e","components/general/CardBody/CardBody.d.ts":"2127ff6eef2a","components/general/CardBody/CardBody.prompt.md":"6bb0c8cdfc86","components/general/CardTitle/CardTitle.jsx":"f00bbbad9a26","components/general/CardTitle/CardTitle.d.ts":"c878140dd086","components/general/CardTitle/CardTitle.prompt.md":"cd77da52a05a","components/general/Divider/Divider.jsx":"e5856933e442","components/general/Divider/Divider.d.ts":"47761b5deefa","components/general/Divider/Divider.prompt.md":"ef8bbcf367cf","components/general/Heading/Heading.jsx":"fd1ae602793a","components/general/Heading/Heading.d.ts":"39d74a989447","components/general/Heading/Heading.prompt.md":"dc4b57519266","components/general/IconTile/IconTile.jsx":"4b2d20b8fb5f","components/general/IconTile/IconTile.d.ts":"0e316064a6e8","components/general/IconTile/IconTile.prompt.md":"c719ff4bf28a","components/general/Input/Input.jsx":"099ac5e0e1a2","components/general/Input/Input.d.ts":"fe47d0eda958","components/general/Input/Input.prompt.md":"a0fcb47f58a2","components/general/Text/Text.jsx":"0b1a44c0bcf8","components/general/Text/Text.d.ts":"96b7667dc4b4","components/general/Text/Text.prompt.md":"c26399f88167"},"inlinedExternals":[],"builtBy":"cc-design-sync"} */
"use strict";
var AplicacaoCertaUI = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // <define:import.meta.env>
  var init_define_import_meta_env = __esm({
    "<define:import.meta.env>"() {
    }
  });

  // shim:react-shim
  var require_react_shim = __commonJS({
    "shim:react-shim"(exports, module) {
      init_define_import_meta_env();
      var R = window.React;
      function np(p, k) {
        var o = {};
        for (var x in p) if (x !== "children") o[x] = p[x];
        if (k !== void 0) o.key = k;
        return o;
      }
      function jsx9(t, p, k) {
        var c = p && p.children;
        return c === void 0 ? R.createElement(t, np(p, k)) : R.createElement(t, np(p, k), c);
      }
      function jsxs2(t, p, k) {
        return R.createElement.apply(R, [t, np(p, k)].concat(p.children));
      }
      module.exports = R;
      module.exports.jsx = jsx9;
      module.exports.jsxs = jsxs2;
      module.exports.jsxDEV = function(t, p, k, s) {
        return (s ? jsxs2 : jsx9)(t, p, k);
      };
      module.exports.Fragment = R.Fragment;
    }
  });

  // dist/index.js
  var index_exports = {};
  __export(index_exports, {
    Badge: () => Badge,
    Button: () => Button,
    Card: () => Card,
    CardBody: () => CardBody,
    CardTitle: () => CardTitle,
    Divider: () => Divider,
    Heading: () => Heading,
    IconTile: () => IconTile,
    Input: () => Input,
    Text: () => Text
  });
  init_define_import_meta_env();
  var React = __toESM(require_react_shim(), 1);
  var import_jsx_runtime = __toESM(require_react_shim(), 1);
  var React2 = __toESM(require_react_shim(), 1);
  var import_jsx_runtime2 = __toESM(require_react_shim(), 1);
  var React3 = __toESM(require_react_shim(), 1);
  var import_jsx_runtime3 = __toESM(require_react_shim(), 1);
  var React4 = __toESM(require_react_shim(), 1);
  var import_jsx_runtime4 = __toESM(require_react_shim(), 1);
  var import_jsx_runtime5 = __toESM(require_react_shim(), 1);
  var import_jsx_runtime6 = __toESM(require_react_shim(), 1);
  var React5 = __toESM(require_react_shim(), 1);
  var import_jsx_runtime7 = __toESM(require_react_shim(), 1);
  var React6 = __toESM(require_react_shim(), 1);
  var import_jsx_runtime8 = __toESM(require_react_shim(), 1);
  function cx(...parts) {
    return parts.filter(Boolean).join(" ");
  }
  var Button = React.forwardRef(
    ({ variant = "primary", size = "md", className, children, ...rest }, ref) => {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          ref,
          className: cx(
            "ac-button",
            `ac-button--${variant}`,
            variant !== "icon" && `ac-button--${size}`,
            className
          ),
          ...rest,
          children
        }
      );
    }
  );
  Button.displayName = "Button";
  function cx2(...parts) {
    return parts.filter(Boolean).join(" ");
  }
  var Card = React2.forwardRef(
    ({ variant = "default", className, children, ...rest }, ref) => {
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "div",
        {
          ref,
          className: cx2("ac-card", variant === "glow" && "ac-card--glow", className),
          ...rest,
          children
        }
      );
    }
  );
  Card.displayName = "Card";
  function CardTitle({ className, children, ...rest }) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { className: cx2("ac-card__title", className), ...rest, children });
  }
  function CardBody({ className, children, ...rest }) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: cx2("ac-card__body", className), ...rest, children });
  }
  function cx3(...parts) {
    return parts.filter(Boolean).join(" ");
  }
  var Badge = React3.forwardRef(
    ({ variant = "gold", className, children, ...rest }, ref) => {
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { ref, className: cx3("ac-badge", `ac-badge--${variant}`, className), ...rest, children });
    }
  );
  Badge.displayName = "Badge";
  function cx4(...parts) {
    return parts.filter(Boolean).join(" ");
  }
  var IconTile = React4.forwardRef(
    ({ icon, className, ...rest }, ref) => {
      return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { ref, className: cx4("ac-icon-tile", className), ...rest, children: icon });
    }
  );
  IconTile.displayName = "IconTile";
  function cx5(...parts) {
    return parts.filter(Boolean).join(" ");
  }
  function Heading({ level = 2, as, gradient, className, children, ...rest }) {
    const Tag = as ?? `h${level}`;
    return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
      Tag,
      {
        className: cx5("ac-heading", `ac-heading--${level}`, gradient && "ac-heading--gradient", className),
        ...rest,
        children
      }
    );
  }
  function cx6(...parts) {
    return parts.filter(Boolean).join(" ");
  }
  function Text({ size = "base", muted, eyebrow, as = "p", className, children, ...rest }) {
    const Tag = as;
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
      Tag,
      {
        className: cx6(
          "ac-text",
          !eyebrow && `ac-text--${size}`,
          muted && !eyebrow && "ac-text--muted",
          eyebrow && "ac-text--eyebrow",
          className
        ),
        ...rest,
        children
      }
    );
  }
  function cx7(...parts) {
    return parts.filter(Boolean).join(" ");
  }
  var idCounter = 0;
  var Input = React5.forwardRef(
    ({ label, wrapperClassName, className, id, ...rest }, ref) => {
      const generatedId = React5.useId ? React5.useId() : `ac-field-${++idCounter}`;
      const inputId = id ?? generatedId;
      return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: cx7("ac-field", wrapperClassName), children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("label", { className: "ac-field__label", htmlFor: inputId, children: label }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("input", { ref, id: inputId, className: cx7("ac-field__input", className), ...rest })
      ] });
    }
  );
  Input.displayName = "Input";
  function cx8(...parts) {
    return parts.filter(Boolean).join(" ");
  }
  var Divider = React6.forwardRef(({ className, ...rest }, ref) => {
    return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("hr", { ref, className: cx8("ac-divider", className), ...rest });
  });
  Divider.displayName = "Divider";
  return __toCommonJS(index_exports);
})();
window.AplicacaoCertaUI=AplicacaoCertaUI.__dsMainNs?Object.assign({},AplicacaoCertaUI,AplicacaoCertaUI.__dsMainNs,{__dsMainNs:undefined}):AplicacaoCertaUI;
