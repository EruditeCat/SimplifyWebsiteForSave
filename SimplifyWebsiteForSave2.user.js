// ==UserScript==
// @name            简化网站以存储2
// @namespace       https://github.com/EruditeCat/SimplifyWebsiteForSave/tree/master
// @description     重写的简化网站以存储
// @version         1.1.34.1
// @author          EruditePig
// @include         *
///////// @exclude         file://*
// @grant           GM_registerMenuCommand
// @run-at          document-end
// ==/UserScript==]


(function () {
    'use strict';

    /**
     * 以下Hotkey的代码来自hotkeys-js v3.8.7
     * 我修改了两处：
     * 1. dispatch函数中，保证按了ESC后，_downKeys数组清零，相当于强制ESC键不能绑定快捷键
     * 2. eventHandler函数中，在执行回调函数前，_downKeys数组清零，相当于只要命中一个快捷键，则清空
     */
    (function (global, factory) {
        typeof exports === 'object' && typeof module !== 'undefined' ? module.exports = factory() :
            typeof define === 'function' && define.amd ? define(factory) :
            (global = typeof globalThis !== 'undefined' ? globalThis : global || self, global.hotkeys = factory());
    }(this, (function () {
        'use strict';

        var isff = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase().indexOf('firefox') > 0 : false; // 绑定事件

        function addEvent(object, event, method) {
            if (object.addEventListener) {
                object.addEventListener(event, method, false);
            } else if (object.attachEvent) {
                object.attachEvent("on".concat(event), function () {
                    method(window.event);
                });
            }
        } // 修饰键转换成对应的键码


        function getMods(modifier, key) {
            var mods = key.slice(0, key.length - 1);

            for (var i = 0; i < mods.length; i++) {
                mods[i] = modifier[mods[i].toLowerCase()];
            }

            return mods;
        } // 处理传的key字符串转换成数组


        function getKeys(key) {
            if (typeof key !== 'string') key = '';
            key = key.replace(/\s/g, ''); // 匹配任何空白字符,包括空格、制表符、换页符等等

            var keys = key.split(','); // 同时设置多个快捷键，以','分割

            var index = keys.lastIndexOf(''); // 快捷键可能包含','，需特殊处理

            for (; index >= 0;) {
                keys[index - 1] += ',';
                keys.splice(index, 1);
                index = keys.lastIndexOf('');
            }

            return keys;
        } // 比较修饰键的数组


        function compareArray(a1, a2) {
            var arr1 = a1.length >= a2.length ? a1 : a2;
            var arr2 = a1.length >= a2.length ? a2 : a1;
            var isIndex = true;

            for (var i = 0; i < arr1.length; i++) {
                if (arr2.indexOf(arr1[i]) === -1) isIndex = false;
            }

            return isIndex;
        }

        var _keyMap = {
            backspace: 8,
            tab: 9,
            clear: 12,
            enter: 13,
            return: 13,
            esc: 27,
            escape: 27,
            space: 32,
            left: 37,
            up: 38,
            right: 39,
            down: 40,
            del: 46,
            delete: 46,
            ins: 45,
            insert: 45,
            home: 36,
            end: 35,
            pageup: 33,
            pagedown: 34,
            capslock: 20,
            num_0: 96,
            num_1: 97,
            num_2: 98,
            num_3: 99,
            num_4: 100,
            num_5: 101,
            num_6: 102,
            num_7: 103,
            num_8: 104,
            num_9: 105,
            num_multiply: 106,
            num_add: 107,
            num_enter: 108,
            num_subtract: 109,
            num_decimal: 110,
            num_divide: 111,
            '⇪': 20,
            ',': 188,
            '.': 190,
            '/': 191,
            '`': 192,
            '-': isff ? 173 : 189,
            '=': isff ? 61 : 187,
            ';': isff ? 59 : 186,
            '\'': 222,
            '[': 219,
            ']': 221,
            '\\': 220
        }; // Modifier Keys

        var _modifier = {
            // shiftKey
            '⇧': 16,
            shift: 16,
            // altKey
            '⌥': 18,
            alt: 18,
            option: 18,
            // ctrlKey
            '⌃': 17,
            ctrl: 17,
            control: 17,
            // metaKey
            '⌘': 91,
            cmd: 91,
            command: 91
        };
        var modifierMap = {
            16: 'shiftKey',
            18: 'altKey',
            17: 'ctrlKey',
            91: 'metaKey',
            shiftKey: 16,
            ctrlKey: 17,
            altKey: 18,
            metaKey: 91
        };
        var _mods = {
            16: false,
            18: false,
            17: false,
            91: false
        };
        var _handlers = {}; // F1~F12 special key

        for (var k = 1; k < 20; k++) {
            _keyMap["f".concat(k)] = 111 + k;
        }

        var _downKeys = []; // 记录摁下的绑定键

        var _scope = 'all'; // 默认热键范围

        var elementHasBindEvent = []; // 已绑定事件的节点记录
        // 返回键码

        var code = function code(x) {
            return _keyMap[x.toLowerCase()] || _modifier[x.toLowerCase()] || x.toUpperCase().charCodeAt(0);
        }; // 设置获取当前范围（默认为'所有'）


        function setScope(scope) {
            _scope = scope || 'all';
        } // 获取当前范围


        function getScope() {
            return _scope || 'all';
        } // 获取摁下绑定键的键值


        function getPressedKeyCodes() {
            return _downKeys.slice(0);
        } // 表单控件控件判断 返回 Boolean
        // hotkey is effective only when filter return true


        function filter(event) {
            var target = event.target || event.srcElement;
            var tagName = target.tagName;
            var flag = true; // ignore: isContentEditable === 'true', <input> and <textarea> when readOnly state is false, <select>

            if (target.isContentEditable || (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') && !target.readOnly) {
                flag = false;
            }

            return flag;
        } // 判断摁下的键是否为某个键，返回true或者false


        function isPressed(keyCode) {
            if (typeof keyCode === 'string') {
                keyCode = code(keyCode); // 转换成键码
            }

            return _downKeys.indexOf(keyCode) !== -1;
        } // 循环删除handlers中的所有 scope(范围)


        function deleteScope(scope, newScope) {
            var handlers;
            var i; // 没有指定scope，获取scope

            if (!scope) scope = getScope();

            for (var key in _handlers) {
                if (Object.prototype.hasOwnProperty.call(_handlers, key)) {
                    handlers = _handlers[key];

                    for (i = 0; i < handlers.length;) {
                        if (handlers[i].scope === scope) handlers.splice(i, 1);
                        else i++;
                    }
                }
            } // 如果scope被删除，将scope重置为all


            if (getScope() === scope) setScope(newScope || 'all');
        } // 清除修饰键


        function clearModifier(event) {
            var key = event.keyCode || event.which || event.charCode;

            var i = _downKeys.indexOf(key); // 从列表中清除按压过的键


            if (i >= 0) {
                _downKeys.splice(i, 1);
            } // 特殊处理 cmmand 键，在 cmmand 组合快捷键 keyup 只执行一次的问题


            if (event.key && event.key.toLowerCase() === 'meta') {
                _downKeys.splice(0, _downKeys.length);
            } // 修饰键 shiftKey altKey ctrlKey (command||metaKey) 清除


            if (key === 93 || key === 224) key = 91;

            if (key in _mods) {
                _mods[key] = false; // 将修饰键重置为false

                for (var k in _modifier) {
                    if (_modifier[k] === key) hotkeys[k] = false;
                }
            }
        }

        function unbind(keysInfo) {
            // unbind(), unbind all keys
            if (!keysInfo) {
                Object.keys(_handlers).forEach(function (key) {
                    return delete _handlers[key];
                });
            } else if (Array.isArray(keysInfo)) {
                // support like : unbind([{key: 'ctrl+a', scope: 's1'}, {key: 'ctrl-a', scope: 's2', splitKey: '-'}])
                keysInfo.forEach(function (info) {
                    if (info.key) eachUnbind(info);
                });
            } else if (typeof keysInfo === 'object') {
                // support like unbind({key: 'ctrl+a, ctrl+b', scope:'abc'})
                if (keysInfo.key) eachUnbind(keysInfo);
            } else if (typeof keysInfo === 'string') {
                for (var _len = arguments.length, args = new Array(_len > 1 ? _len - 1 : 0), _key = 1; _key < _len; _key++) {
                    args[_key - 1] = arguments[_key];
                }

                // support old method
                // eslint-disable-line
                var scope = args[0],
                    method = args[1];

                if (typeof scope === 'function') {
                    method = scope;
                    scope = '';
                }

                eachUnbind({
                    key: keysInfo,
                    scope: scope,
                    method: method,
                    splitKey: '+'
                });
            }
        } // 解除绑定某个范围的快捷键


        var eachUnbind = function eachUnbind(_ref) {
            var key = _ref.key,
                scope = _ref.scope,
                method = _ref.method,
                _ref$splitKey = _ref.splitKey,
                splitKey = _ref$splitKey === void 0 ? '+' : _ref$splitKey;
            var multipleKeys = getKeys(key);
            multipleKeys.forEach(function (originKey) {
                var unbindKeys = originKey.split(splitKey);
                var len = unbindKeys.length;
                var lastKey = unbindKeys[len - 1];
                var keyCode = lastKey === '*' ? '*' : code(lastKey);
                if (!_handlers[keyCode]) return; // 判断是否传入范围，没有就获取范围

                if (!scope) scope = getScope();
                var mods = len > 1 ? getMods(_modifier, unbindKeys) : [];
                _handlers[keyCode] = _handlers[keyCode].map(function (record) {
                    // 通过函数判断，是否解除绑定，函数相等直接返回
                    var isMatchingMethod = method ? record.method === method : true;

                    if (isMatchingMethod && record.scope === scope && compareArray(record.mods, mods)) {
                        return {};
                    }

                    return record;
                });
            });
        }; // 对监听对应快捷键的回调函数进行处理


        function eventHandler(event, handler, scope) {
            var modifiersMatch; // 看它是否在当前范围

            if (handler.scope === scope || handler.scope === 'all') {
                // 检查是否匹配修饰符（如果有返回true）
                modifiersMatch = handler.mods.length > 0;

                for (var y in _mods) {
                    if (Object.prototype.hasOwnProperty.call(_mods, y)) {
                        if (!_mods[y] && handler.mods.indexOf(+y) > -1 || _mods[y] && handler.mods.indexOf(+y) === -1) {
                            modifiersMatch = false;
                        }
                    }
                } // 调用处理程序，如果是修饰键不做处理

                // mod by sjx 2021-12-11 在执行回调函数前，_downKeys数组清零，相当于只要命中一个快捷键，则清空
                _downKeys = [];
                if (handler.mods.length === 0 && !_mods[16] && !_mods[18] && !_mods[17] && !_mods[91] || modifiersMatch || handler.shortcut === '*') {
                    if (handler.method(event, handler) === false) {
                        if (event.preventDefault) event.preventDefault();
                        else event.returnValue = false;
                        if (event.stopPropagation) event.stopPropagation();
                        if (event.cancelBubble) event.cancelBubble = true;
                    }
                }
            }
        } // 处理keydown事件


        function dispatch(event) {
            var asterisk = _handlers['*'];
            var key = event.keyCode || event.which || event.charCode; // 表单控件过滤 默认表单控件不触发快捷键

            if (!hotkeys.filter.call(this, event)) return; // Gecko(Firefox)的command键值224，在Webkit(Chrome)中保持一致
            // Webkit左右 command 键值不一样

            if (key === 93 || key === 224) key = 91;

            // modify by sjx 2021-12-11 保证按了ESC后，_downKeys数组清零
            if (key === 27) {
                _downKeys = [];
                return;
            }
            /**
             * Collect bound keys
             * If an Input Method Editor is processing key input and the event is keydown, return 229.
             * https://stackoverflow.com/questions/25043934/is-it-ok-to-ignore-keydown-events-with-keycode-229
             * http://lists.w3.org/Archives/Public/www-dom/2010JulSep/att-0182/keyCode-spec.html
             */

            if (_downKeys.indexOf(key) === -1 && key !== 229) _downKeys.push(key);
            /**
             * Jest test cases are required.
             * ===============================
             */

            ['ctrlKey', 'altKey', 'shiftKey', 'metaKey'].forEach(function (keyName) {
                var keyNum = modifierMap[keyName];

                if (event[keyName] && _downKeys.indexOf(keyNum) === -1) {
                    _downKeys.push(keyNum);
                } else if (!event[keyName] && _downKeys.indexOf(keyNum) > -1) {
                    _downKeys.splice(_downKeys.indexOf(keyNum), 1);
                } else if (keyName === 'metaKey' && event[keyName] && _downKeys.length === 3) {
                    /**
                     * Fix if Command is pressed:
                     * ===============================
                     */
                    if (!(event.ctrlKey || event.shiftKey || event.altKey)) {
                        _downKeys = _downKeys.slice(_downKeys.indexOf(keyNum));
                    }
                }
            });
            /**
             * -------------------------------
             */

            if (key in _mods) {
                _mods[key] = true; // 将特殊字符的key注册到 hotkeys 上

                for (var k in _modifier) {
                    if (_modifier[k] === key) hotkeys[k] = true;
                }

                if (!asterisk) return;
            } // 将 modifierMap 里面的修饰键绑定到 event 中


            for (var e in _mods) {
                if (Object.prototype.hasOwnProperty.call(_mods, e)) {
                    _mods[e] = event[modifierMap[e]];
                }
            }
            /**
             * https://github.com/jaywcjlove/hotkeys/pull/129
             * This solves the issue in Firefox on Windows where hotkeys corresponding to special characters would not trigger.
             * An example of this is ctrl+alt+m on a Swedish keyboard which is used to type μ.
             * Browser support: https://caniuse.com/#feat=keyboardevent-getmodifierstate
             */


            if (event.getModifierState && !(event.altKey && !event.ctrlKey) && event.getModifierState('AltGraph')) {
                if (_downKeys.indexOf(17) === -1) {
                    _downKeys.push(17);
                }

                if (_downKeys.indexOf(18) === -1) {
                    _downKeys.push(18);
                }

                _mods[17] = true;
                _mods[18] = true;
            } // 获取范围 默认为 `all`


            var scope = getScope(); // 对任何快捷键都需要做的处理

            if (asterisk) {
                for (var i = 0; i < asterisk.length; i++) {
                    if (asterisk[i].scope === scope && (event.type === 'keydown' && asterisk[i].keydown || event.type === 'keyup' && asterisk[i].keyup)) {
                        eventHandler(event, asterisk[i], scope);
                    }
                }
            } // key 不在 _handlers 中返回

            if (!(key in _handlers)) return;

            for (var _i = 0; _i < _handlers[key].length; _i++) {
                if (event.type === 'keydown' && _handlers[key][_i].keydown || event.type === 'keyup' && _handlers[key][_i].keyup) {
                    if (_handlers[key][_i].key) {
                        var record = _handlers[key][_i];
                        var splitKey = record.splitKey;
                        var keyShortcut = record.key.split(splitKey);
                        var _downKeysCurrent = []; // 记录当前按键键值

                        for (var a = 0; a < keyShortcut.length; a++) {
                            _downKeysCurrent.push(code(keyShortcut[a]));
                        }

                        if (_downKeysCurrent.sort().join('') === _downKeys.sort().join('')) {
                            // 找到处理内容
                            eventHandler(event, record, scope);
                        }
                    }
                }
            }
        } // 判断 element 是否已经绑定事件


        function isElementBind(element) {
            return elementHasBindEvent.indexOf(element) > -1;
        }

        function hotkeys(key, option, method) {
            _downKeys = [];
            var keys = getKeys(key); // 需要处理的快捷键列表

            var mods = [];
            var scope = 'all'; // scope默认为all，所有范围都有效

            var element = document; // 快捷键事件绑定节点

            var i = 0;
            var keyup = false;
            var keydown = true;
            var splitKey = '+'; // 对为设定范围的判断

            if (method === undefined && typeof option === 'function') {
                method = option;
            }

            if (Object.prototype.toString.call(option) === '[object Object]') {
                if (option.scope) scope = option.scope; // eslint-disable-line

                if (option.element) element = option.element; // eslint-disable-line

                if (option.keyup) keyup = option.keyup; // eslint-disable-line

                if (option.keydown !== undefined) keydown = option.keydown; // eslint-disable-line

                if (typeof option.splitKey === 'string') splitKey = option.splitKey; // eslint-disable-line
            }

            if (typeof option === 'string') scope = option; // 对于每个快捷键进行处理

            for (; i < keys.length; i++) {
                key = keys[i].split(splitKey); // 按键列表

                mods = []; // 如果是组合快捷键取得组合快捷键

                if (key.length > 1) mods = getMods(_modifier, key); // 将非修饰键转化为键码

                key = key[key.length - 1];
                key = key === '*' ? '*' : code(key); // *表示匹配所有快捷键
                // 判断key是否在_handlers中，不在就赋一个空数组

                if (!(key in _handlers)) _handlers[key] = [];

                _handlers[key].push({
                    keyup: keyup,
                    keydown: keydown,
                    scope: scope,
                    mods: mods,
                    shortcut: keys[i],
                    method: method,
                    key: keys[i],
                    splitKey: splitKey
                });
            } // 在全局document上设置快捷键


            if (typeof element !== 'undefined' && !isElementBind(element) && window) {
                elementHasBindEvent.push(element);
                addEvent(element, 'keydown', function (e) {
                    dispatch(e);
                });
                addEvent(window, 'focus', function () {
                    _downKeys = [];
                });
                addEvent(element, 'keyup', function (e) {
                    dispatch(e);
                    clearModifier(e);
                });
            }
        }

        var _api = {
            setScope: setScope,
            getScope: getScope,
            deleteScope: deleteScope,
            getPressedKeyCodes: getPressedKeyCodes,
            isPressed: isPressed,
            filter: filter,
            unbind: unbind
        };

        for (var a in _api) {
            if (Object.prototype.hasOwnProperty.call(_api, a)) {
                hotkeys[a] = _api[a];
            }
        }

        if (typeof window !== 'undefined') {
            var _hotkeys = window.hotkeys;

            hotkeys.noConflict = function (deep) {
                if (deep && window.hotkeys === hotkeys) {
                    window.hotkeys = _hotkeys;
                }

                return hotkeys;
            };

            window.hotkeys = hotkeys;
        }

        return hotkeys;

    })));
    // 工具函数集合
    class Tools {
        constructor() {}

        // 删除所有的Sibling节点
        static RemoveAllSiblings(el, includeParentsSiblings = true) {
            if(el==undefined) return;
            do {
                let parent = el.parentElement;
                if (parent) {
                    Array.from(parent.children).forEach((child) => {
                        if (child !== el && child.tagName !== "STYLE" && child.tagName !== "LINK") {
                            child.remove();
                        }
                    });
                }
                el = parent ? parent : undefined;
            } while (includeParentsSiblings && el && el !== document.body)
        }

        static RemoveSelfAndChildren(el){
            if(el==undefined) return;
            el?.remove()
        }

        // 把节点及父元素的background属性删除
        static MakeBackgroundWhite(el) {
            if(el==undefined) return;
            do {
                el.style.backgroundImage = "none";
                el.style.backgroundColor = "white";
                el = el.parentElement ? el.parentElement : undefined;
            } while (el && el !== document.parentElement)
        }

        // 设置margin
        static SetContentCenterAndLarge(el) {
            if(el==undefined) return;
            do {
                Tools.SetStyles(el, {
                    "margin-left": '0px',
                    'margin-right': '0px',
                    'padding-left': '0px',
                    'padding-right': '0px',
                    'box-shadow': 'none',
                    'border': 'none',
                    'width': '100%',
                    'max-width': 'none',
                    'display': 'block',
                });
                el = el.parentElement ? el.parentElement : undefined;
            } while (el && el !== document.body)
            Tools.SetStyles(el, {
                "margin-left": '50px',
                'margin-right': '50px',
                'padding-left': '0px',
                'padding-right': '0px',
                'box-shadow': 'none',
                'border': 'none',
                'width': 'calc(100% - 100px)',
                'max-width': 'none',
                'overflow': 'auto',
                'display': 'block',
            });
        }

        static SetStyles(el, styles) {
            if (!el || !styles) return;
            Object.entries(styles).forEach(([key, value]) => {
                if (value == null) return;
                if (key.includes('-')) el.style.setProperty(key, value);
                else el.style[key] = value;
            });
        }

        static SetStylesForMatches(selector, styles, root = document) {
            root.querySelectorAll(selector).forEach((el) => Tools.SetStyles(el, styles));
        }

        static RemoveMatches(selector, root = document) {
            root.querySelectorAll(selector).forEach((el) => el.remove());
        }

        static CountMatches(selector, root = document) {
            return root.querySelectorAll(selector).length;
        }

        static RemovePreviousElements(el, count = 1) {
            let current = el;
            for (let i = 0; i < count && current; i++) {
                current = current.previousElementSibling;
                if (current) current.remove();
            }
        }

        static RemoveSiblingsOfMatches(selector, root = document) {
            root.querySelectorAll(selector).forEach((el) => {
                let parent = el.parentElement;
                if (!parent) return;
                Array.from(parent.children).forEach((child) => {
                    if (child !== el) child.remove();
                });
            });
        }

        static GetMatchingAncestors(el, selector) {
            let result = [];
            let current = el?.parentElement;
            while (current) {
                if (current.matches(selector)) result.push(current);
                current = current.parentElement;
            }
            return result;
        }

        static ElementMatches(el, selector) {
            return !!(el && typeof el.matches === "function" && el.matches(selector));
        }

        static ElementHasDescendant(el, selector) {
            return !!el?.querySelector(selector);
        }

        static CreateElement(tagName, className, parent) {
            let el = document.createElement(tagName);
            if (className) el.className = className;
            if (parent) parent.appendChild(el);
            return el;
        }

        static WriteStylesheet(css) {
            const sheet = new CSSStyleSheet();
            sheet.replaceSync(css);
            document.adoptedStyleSheets = [
                ...document.adoptedStyleSheets,
                sheet
            ];
        }

        // 把所有details元素设置为open状态
        static SetAllDetailsElemsOpen(){
            let detailElems = document.getElementsByTagName('details');
            for(let i=0; i<detailElems.length; i++){
                detailElems[i].open = true;
            }

        }

        // 监控页面变化
        static ObserveDOM( elem, callback ){
            let MutationObserver = window.MutationObserver || window.WebKitMutationObserver;
            if( !elem || elem.nodeType !== 1 ) return;

            if( MutationObserver ){
                // define a new observer
                let mutationObserver = new MutationObserver(callback)

                // have the observer observe foo for changes in children
                mutationObserver.observe( elem, { childList:true, subtree:true })
                return mutationObserver
            }

            // browser support fallback
            else if( window.addEventListener ){
                elem.addEventListener('DOMNodeInserted', callback, false)
                elem.addEventListener('DOMNodeRemoved', callback, false)
            }
        }

        static _hotkeyToastElem = null;
        static _hotkeyToastHideTimer = null;
        static _hotkeyToastCleanupTimer = null;

        static _ensureHotkeyToast() {
            if (Tools._hotkeyToastElem) return Tools._hotkeyToastElem;

            Tools.WriteStylesheet(`
#__sjx_hotkey_toast {
    position: fixed;
    top: 16px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.78);
    color: #fff;
    padding: 8px 12px;
    border-radius: 6px;
    font-size: 14px;
    line-height: 1.4;
    z-index: 2147483647;
    pointer-events: none;
    opacity: 0;
    display: none;
}
            `);

            let el = document.createElement("div");
            el.id = "__sjx_hotkey_toast";
            el.setAttribute("role", "status");
            (document.body || document.documentElement).appendChild(el);
            Tools._hotkeyToastElem = el;
            return el;
        }

        static ShowHotkeyToast(message, durationMs = 1200) {
            let el = Tools._ensureHotkeyToast();
            el.textContent = message;

            if (Tools._hotkeyToastHideTimer) clearTimeout(Tools._hotkeyToastHideTimer);
            if (Tools._hotkeyToastCleanupTimer) clearTimeout(Tools._hotkeyToastCleanupTimer);

            el.style.display = "block";
            el.style.transition = "none";
            el.style.opacity = "0";

            let fadeIn = () => {
                el.style.transition = "opacity 180ms ease";
                el.style.opacity = "1";
            };
            if (typeof requestAnimationFrame === "function") requestAnimationFrame(fadeIn);
            else fadeIn();

            Tools._hotkeyToastHideTimer = setTimeout(() => {
                el.style.opacity = "0";
                Tools._hotkeyToastCleanupTimer = setTimeout(() => {
                    el.style.display = "none";
                }, 220);
            }, durationMs);
        }
    }

    // 特征类基类
    class BasePattern {
        constructor() {}

        // 判断是否匹配当前的Pattern
        static IsMatch() {
            alert("子类忘记实现匹配判断函数了。");
            return false;
        }
        // 子类都要实现的Simplify函数
        autoProcessHtml() {
            alert("子类忘记实现自动处理网页函数。");
        }
        // 子类都要实现的手动Simplify函数
        manualProcessHtml() {
            alert("子类忘记实现手动处理网页函数")
        }
    }

    class CnblogPattern1 extends BasePattern {
        constructor() {
            super();
        }

        // 判断是否匹配当前的Pattern
        static IsMatch() {
            /*https://www.cnblogs.com/Fly-Bob/p/15336351.html
              https://www.cnblogs.com/Can-daydayup/p/12008874.html
              https://www.cnblogs.com/cxyxz/p/15385361.html
              body -> id:top_nav
                   -> id:home
                     -> id:header
                     -> id:main
                       -> id:mainContent
                       -> id:sideBar
                     -> id:footer
            */
            return window.location.href.search(/.*www\.cnblogs\.com\/.*\/p\/.*/) == 0;
        }

        autoProcessHtml() {
            // 清理class=post节点的所有sibling
            let ele = document.getElementsByClassName("post")[0];
            Tools.RemoveAllSiblings(ele);
            // 删除id=blog_post_info_block
            document.getElementById("blog_post_info_block")?.remove();


            // 改变id=mainContent的margin-left
            // 删除所有背景
            Tools.MakeBackgroundWhite(ele)
            Tools.SetContentCenterAndLarge(ele)

            // 把所有details元素设置为open状态
            Tools.SetAllDetailsElemsOpen()
            Array.from(document.getElementsByClassName("cnblogs_code_hide")).forEach(e => e.style.display = "block");

            // 修改代码的字体
            document.styleSheets[0].insertRule('.postBody .cnblogs-markdown code.hljs.highlighter-hljs,.cnblogs_code pre,.cnblogs_code span{font-family:Consolas !important}', 0);
        }
    }

    class CSDNPattern1 extends BasePattern {
        constructor() {
            super();
        }

        // 判断是否匹配当前的Pattern
        static IsMatch() {
            /*https://www.cnblogs.com/Fly-Bob/p/15336351.html
              https://www.cnblogs.com/Can-daydayup/p/12008874.html
              https://www.cnblogs.com/cxyxz/p/15385361.html
              body -> id:top_nav
                   -> id:home
                     -> id:header
                     -> id:main
                       -> id:mainContent
                       -> id:sideBar
                     -> id:footer
            */
            return window.location.href.search(/.*blog\.csdn\.net.*/) == 0;
        }

        autoProcessHtml() {

            var simplifyInterval = setInterval(_Simplify, 500);

            function _Simplify() {
                if (document.readyState != "complete") {
                    console.log("简化网页以存储：等待CSDN加载结束");
                    return;
                }
                clearInterval(simplifyInterval);

                let ele = document.getElementsByClassName("blog-content-box")[0]
                // 清理class=post节点的所有sibling
                Tools.RemoveAllSiblings(ele);
                // 删除id=blog_post_info_block
                document.getElementById("blog_post_info_block")?.remove();
                Tools.RemoveMatches(".article-info-box");
                document.getElementById("blogColumnPayAdvert")?.remove();

                // 改变id=mainContent的margin-left
                // 删除所有背景
                Tools.MakeBackgroundWhite(ele)
                Tools.SetContentCenterAndLarge(ele)
                // 删除login modal窗口
                Tools.RemoveSelfAndChildren(document.getElementsByClassName("passport-login-container")?.[0]);


                // 把所有details元素设置为open状态
                Tools.SetAllDetailsElemsOpen()

                // 内容区开启复制，且复制了不在尾巴上增加版权说明
                let content_views = document.querySelector("#content_views")
                content_views.replaceWith(content_views.cloneNode(true));
                csdn.copyright.textData = "";

                // 去除不让选择的状态
                Tools.WriteStylesheet(`
#content_views pre,
#content_views pre code {
    -webkit-touch-callout: auto !important;
    -webkit-user-select: auto !important;
    -khtml-user-select: auto !important;
    -moz-user-select: auto !important;
    -ms-user-select: auto !important;
    user-select: auto !important;
}
                `)

                //自动展开代码块
                const pres = Array.from(document.querySelectorAll('main div.blog-content-box pre.set-code-hide'))
                const presBox = Array.from(document.querySelectorAll('.hide-preCode-box'))

                pres.forEach((pre) => {
                    pre.style.height = 'unset'
                    pre.style.maxHeight = 'unset'
                })
                presBox.forEach((box) => {
                    box.style.display = 'none'
                })

                // 让代码可以复制
                let buttons = document.getElementsByClassName('hljs-button signin active');
                Array.from(buttons).forEach((btn) => {
                    // 更改标题
                    btn.dataset.title = "复制";

                    // 移除点击事件
                    btn.setAttribute("onclick", "");

                    // 克隆按钮
                    let elClone = btn.cloneNode(true);

                    // 替回按钮
                    btn.parentNode.replaceChild(elClone, btn);

                    // 重新添加点击事件
                    elClone.addEventListener("click", (e) => {
                        // 实现复制
                        const parentPreBlock = e.target.closest("pre");
                        let elements = parentPreBlock.querySelectorAll("code");
                        let codeBlock = elements.length == 1 ? Array.prototype.slice.call(elements)[0] : Array.prototype.slice.call(elements);
                        navigator.clipboard.writeText(codeBlock.innerText);

                        e.target.dataset.title = "复制成功";
                        setTimeout(() => {
                            e.target.dataset.title = "复制";
                        }, 1000);
                        e.stopPropagation();
                        e.preventDefault();
                    });
                });

                // ↓↓↓↓↓↓↓↓↓↓↓↓↓监视文章列表变化↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓
                Tools.ObserveDOM(document.body, function(m){
                    let addedNodes = [];
                    m.forEach(record => record.addedNodes.length & addedNodes.push(...record.addedNodes))
                    addedNodes.forEach(function(ar){
                        if(ar.nodeName=='DIV'&&ar.className.includes("passport-login-container")){
                            ar.remove();
                            console.log("已删除CSDN登录框");
                        }
                    })
                });
            }
        }
    }

    class JuejinPattern1 extends BasePattern {
        constructor() {
            super();
        }

        static IsMatch() {
            return window.location.href.search(/.*juejin\.cn.*/) == 0;
        }

        autoProcessHtml() {

            var juejinInterval = setInterval(_Simplify, 500);

            function _Simplify() {
                if (document.readyState != "complete") {
                    console.log("简化网页以存储：等待掘金加载结束");
                    return;
                }
                clearInterval(juejinInterval);

                // 清理class=post节点的所有sibling
                let ele = document.getElementsByClassName("markdown-body")[0]
                Tools.RemoveAllSiblings(ele);

                // 把所有details元素设置为open状态
                Tools.SetAllDetailsElemsOpen()

                Tools.MakeBackgroundWhite(ele)
                Tools.SetContentCenterAndLarge(ele)
            }
        }
    }

    class CodeProject extends BasePattern {
        constructor() {
            super();
        }

        static IsMatch() {
            return window.location.href.search(/.*www\.codeproject\.com.*/) == 0;
        }

        autoProcessHtml() {

            Tools.RemoveAllSiblings(document.getElementsByClassName("article-container")[0]);
            Tools.RemoveMatches(".float-right"); // 删除漂浮图片
            let messageBoard = document.getElementById("_MessageBoardctl00_MessageBoard");
            Tools.RemovePreviousElements(messageBoard, 2); // 删除评论
            messageBoard?.remove(); // 删除评论
            document.getElementById("ctl00_RateArticle_RatingTable")?.remove(); // 删除Rate评分
            document.querySelectorAll(".share-list").forEach((el) => {
                el.previousElementSibling?.remove(); // 删除分享部分
                el.remove();
            });
            Tools.RemoveMatches("p.small-text"); // 删除底部无用信息
            Tools.RemoveMatches("div.bottom-promo"); // 删除底部无用信息
            document.querySelectorAll("p img").forEach(x => {
                let src = x.getAttribute("src");
                if (src.startsWith("data:image/gif;base64")) {
                    let s = x.getAttribute("data-srcset");
                    if (s != null) {
                        let imgSrcArr = s.split(',');
                        let imgSrcStr = imgSrcArr[imgSrcArr.length - 1];
                        let imgSrcLastWhiteSpaceIndex = imgSrcStr.lastIndexOf(' ');
                        let imgSrc = imgSrcStr.substring(0, imgSrcLastWhiteSpaceIndex);
                        x.setAttribute("src", imgSrc);
                    } else {
                        let ss = x.getAttribute("data-src");
                        if (ss != null) {
                            x.setAttribute("src", ss);
                        }
                    }
                }
            })

            // 把所有details元素设置为open状态
            Tools.SetAllDetailsElemsOpen()

            Tools.SetContentCenterAndLarge(document.getElementsByClassName("article-container")[0])
            document.getElementById("ctl00_confirmError")?.remove();
        }
    }

    class ZhihuDaily extends BasePattern {
        constructor() {
            super();
        }

        static IsMatch() {
            return window.location.href.search(/.*daily\.zhihu\.com.*/) == 0;
        }

        autoProcessHtml() {

            let intervalCallBack = setInterval(_Simplify, 500);

            function _Simplify() {
                if (document.readyState != "complete") {
                    console.log("简化网页以存储：等待加载结束");
                    return;
                }
                clearInterval(intervalCallBack);

                Tools.RemoveAllSiblings(document.getElementsByClassName("App-main")[0]);
                Tools.SetContentCenterAndLarge(document.getElementsByClassName("App-main")[0])
                Tools.RemoveMatches("div.Daily");
                Tools.RemoveMatches("div.DailyHeader-image");
                Tools.RemoveMatches("p.DailyHeader-imageSource");
                Tools.RemoveMatches("a.view-more");

                Tools.SetStylesForMatches("header.DailyHeader", {
                    "background-color": "white",
                    "height": "0"
                });
                Tools.SetStylesForMatches("p.DailyHeader-title", {
                    "color": "black",
                    "bottom": "auto"
                });
            }

        }
    }

    class ZhihuZhuanlan extends BasePattern{
        constructor() {
            super();
        }

        static IsMatch() {
            return window.location.href.search(/.*zhuanlan\.zhihu\.com.*/) == 0;
        }

        autoProcessHtml() {

            let intervalCallBack = setInterval(_Simplify, 500);

            function _Simplify() {
                if (document.readyState != "complete") {
                    console.log("简化网页以存储：等待加载结束");
                    return;
                }
                clearInterval(intervalCallBack);

                Tools.RemoveSelfAndChildren(document.getElementsByClassName("ColumnPageHeader-Wrapper")[0]);
                Tools.RemoveSelfAndChildren(document.getElementsByClassName("Post-Sub Post-NormalSub")[0]);
                Tools.RemoveSelfAndChildren(document.getElementsByClassName("Sticky RichContent-actions is-bottom")[0]);
                Tools.RemoveSelfAndChildren(document.getElementsByClassName("CornerButtons")[0]);
                Tools.SetContentCenterAndLarge(document.getElementsByClassName("Post-RichTextContainer")[0]);
                Tools.RemoveSelfAndChildren(document.getElementsByClassName("css-1wq6v87")?.[0]);
                Tools.RemoveSelfAndChildren(document.getElementsByClassName("Modal-wrapper undefined Modal-enter-done")?.[0]);
                Tools.WriteStylesheet('img{width:auto!important}')
                document.documentElement.style["overflow"] = "auto";
            }

        }
    }


    class EastMoney extends BasePattern {
        constructor() {
            super();
        }

        static IsMatch() {
            return window.location.href.search(/https:\/\/guba\.eastmoney\.com\/news,[0-9]+,[0-9]+\.html/) == 0;

        }

        autoProcessHtml() {

            let intervalCallBack = setInterval(_Simplify, 500);

            function _Simplify() {
                if (document.readyState != "complete") {
                    console.log("简化网页以存储：等待加载结束");
                    return;
                }
                clearInterval(intervalCallBack);

                document.getElementById("newsEditor")?.remove();
            }

        }
    }

    class WuAiPoJie extends BasePattern {
        constructor() {
            super();
        }

        static IsMatch() {
            return window.location.href.search(/https:\/\/www\.52pojie\.cn\/.*/) == 0;
        }

        autoProcessHtml() {

            let intervalCallBack = setInterval(_Simplify, 500);

            function _Simplify() {
                if (document.readyState != "complete") {
                    console.log("简化网页以存储：等待加载结束");
                    return;
                }
                clearInterval(intervalCallBack);

                let matchAndReplace = [
                    // 尝试从帖子中找到百度盘的提取码(重点是找到提取码的4个[数字+字母]，且前后不是[数字+字母])，并编进链接里
                    {
                        'reason' : "找百度盘提取码，编进链接",
                        'regex' : /(https:\/\/pan\.baidu\.com\/s\/[0-9a-zA-Z\-_]{23})[^\?][\s\S]*[^0-9a-zA-Z]([0-9a-zA-Z]{4})[^0-9a-zA-Z]*/mg,
                        'pred' : function(elem){return elem.innerHTML.search(this['regex']) != -1},
                        'replaceElem' : '<a href="$1?pwd=$2" target="_blank">$1?pwd=$2</a>',
                    },
                    // 如果有百度盘的链接文字，但不是<a>元素，变成<a>元素
                    {
                        'reason' : "找百度盘链接变成<a>",
                        'regex' : /(https:\/\/pan\.baidu\.com\/s\/[0-9a-zA-Z\-_]{23}\?pwd=[0-9a-zA-Z]{4})/mg,
                        'regexWithHref' : /href="(https:\/\/pan\.baidu\.com\/s\/[0-9a-zA-Z\-_]{23}\?pwd=[0-9a-zA-Z]{4})/mg,
                        'pred' : function(elem){
                            return elem.innerHTML.search(this['regexWithHref']) == -1 && elem.innerHTML.search(this['regex']) != -1
                        },
                        'replaceElem' : '<a href="$1" target="_blank">$1</a>',
                    },
                    // 从帖子中找到阿里云的提取码，并编进链接里
                    {
                        'reason' : "找阿里云提取码，编进链接",
                        'regex' : /(https:\/\/www\.(aliyundrive|alipan)\.com\/s\/[0-9a-zA-Z\-_]{11})[^\?][\s\S]*[^0-9a-zA-Z]([0-9a-zA-Z]{4})[^0-9a-zA-Z]*/mg,
                        'pred' : function(elem){return elem.innerHTML.search(this['regex']) != -1},
                        'replaceElem' : '<a href="$1?pwd=$3" target="_blank">$1?pwd=$3</a>',
                    },
                    // 如果有阿里云的链接文字，但不是<a>元素，变成<a>元素,如
                    //https://www.aliyundrive.com/s/TPNfffLsk5n
                    //https://www.alipan.com/s/ei5CZ3wVzXy
                    {
                        'reason' : "找阿里云链接变成<a>",
                        'regex' : /(https:\/\/www\.(aliyundrive|alipan)\.com\/[ts]\/[0-9a-zA-Z\-_]{11,20})/mg,
                        'regexWithHref' : /href="(https:\/\/www\.aliyundrive\.com\/[ts]\/[0-9a-zA-Z\-_]{11,20})/mg,
                        'pred' : function(elem){
                            return elem.innerHTML.search(this['regexWithHref']) == -1 && elem.innerHTML.search(this['regex']) != -1
                        },
                        'replaceElem' : '<a href="$1" target="_blank">$1</a>',
                    },
                    // 如果有蓝奏云的链接文字，但不是<a>元素，变成<a>元素
                    {
                        'reason' : "找蓝奏云链接变成<a>",
                        'regex' : /(https:\/\/ww[a-z]{2}\.lanzou[a-z]{1}\.com\/[0-9a-zA-Z\-_]{12})/mg,
                        'pred' : function(elem){return elem.innerHTML.search(this['regex']) != -1},
                        'replaceElem' : '<a href="$1" target="_blank">$1</a>',
                    },
                ];

                const oldElems = document.getElementsByClassName("t_f");
                for (let i = 0; i < oldElems.length; i++) {
                    for (let j=0; j < matchAndReplace.length; j++){
                        if (matchAndReplace[j]['pred'](oldElems[i])) {
                            const newItem = oldElems[i].cloneNode(true);
                            const replaceHtml = newItem.innerText.replace(matchAndReplace[j]['regex'], matchAndReplace[j]['replaceElem'])
                            newItem.innerHTML += `<hr><b>${matchAndReplace[j]['reason']}</b><hr>`
                            newItem.innerHTML += replaceHtml
                            oldElems[i].parentNode.replaceChild(newItem, oldElems[i]);
                            break;
                        }
                    }
                }
            }
        }
        manualProcessHtml() {

            let intervalCallBack = setInterval(_Simplify, 500);

            function _Simplify() {
                if (document.readyState != "complete") {
                    console.log("简化网页以存储：等待加载结束");
                    return;
                }
                clearInterval(intervalCallBack);
                let ele = document.querySelector("#postlist div td.t_f");
                Tools.RemoveAllSiblings(ele);
            }

        }
    }

    class SMZDM extends BasePattern {
        constructor() {
            super();
        }

        static IsMatch() {
            return window.location.href.search(/https:\/\/post\.smzdm\.com\/.*/) == 0;
        }

        manualProcessHtml() {

            let intervalCallBack = setInterval(_Simplify, 500);

            function _Simplify() {
                if (document.readyState != "complete") {
                    console.log("简化网页以存储：等待加载结束");
                    return;
                }
                clearInterval(intervalCallBack);

                let ele = document.querySelector("#articleId");
                Tools.RemoveAllSiblings(ele);
                Tools.SetContentCenterAndLarge(ele)
                Tools.MakeBackgroundWhite(ele)
            }

        }
    }

    class V2EX extends BasePattern {
        constructor() {
            super();
        }

        static IsMatch() {
            return window.location.href.search(/https:\/\/www\.v2ex\.com\/t\/.*/) == 0;
        }

        autoProcessHtml() {

            let intervalCallBack = setInterval(_Simplify, 500);

            function _Simplify() {
                if (document.readyState != "complete") {
                    console.log("简化网页以存储：等待加载结束");
                    return;
                }
                clearInterval(intervalCallBack);

                let ele = document.querySelector("#Main");
                Tools.RemoveAllSiblings(ele);
                Tools.RemoveMatches('.adsbygoogle');  // 删除google广告
                Tools.RemoveMatches(".fr"); // 删除楼主的头像
                Tools.RemoveSiblingsOfMatches(".header > h1"); // 标题上不需要的元素都删了
                Tools.RemoveMatches(".cell > table > tbody > tr > td:nth-of-type(1)"); // 删除每个回复者的头像
                Tools.RemoveMatches(".ago"); // 删除每个回复的时间显示
                //document.querySelector("#Main > div:last-of-type")?.remove(); // 删除页尾广告

                // 增加楼号
                let eles = document.querySelectorAll('[id^="r_"]')
                for (let i = 1; i <= eles.length; i++) {
                    let tdEle = document.createElement("td");
                    tdEle.innerText = i + "#";
                    tdEle.width = "20";
                    tdEle.valign = "top";
                    tdEle.align = "left";
                    eles[i - 1].querySelector("tr").prepend(tdEle);
                }

                Tools.SetContentCenterAndLarge(ele)
                Tools.MakeBackgroundWhite(ele)
            }
        }
    }

    class Weixin extends BasePattern {
        constructor() {
            super();
        }

        static IsMatch() {
            return window.location.href.search(/https:\/\/mp\.weixin\.qq\.com\/.*/) == 0;
        }

        autoProcessHtml() {

            let intervalCallBack = setInterval(_Simplify, 500);

            function _Simplify() {
                if (document.readyState != "complete") {
                    console.log("简化网页以存储：等待加载结束");
                    return;
                }
                clearInterval(intervalCallBack);

                let ele = document.querySelector(".rich_media_area_primary_inner");
                Tools.RemoveAllSiblings(ele);
                Tools.SetContentCenterAndLarge(ele);
                Tools.MakeBackgroundWhite(ele);

                let title = document.querySelector("#js_name").textContent;
                if (title.includes("土木吧")) {
                    let contentEle = document.querySelector("#js_content");
                    // 先删除前面的到包含“来源”的p元素
                    while (contentEle.firstElementChild.tagName.toLowerCase() != 'p' || !contentEle.firstElementChild.innerText.includes("来源")) {
                        contentEle.removeChild(contentEle.firstElementChild);
                    }
                }
            }
        }
    }

    class Kanxue extends BasePattern{
        constructor() {
            super();
        }

        static IsMatch() {
            return window.location.href.search(/https:\/\/bbs\.kanxue\.com\/.*/) == 0;
        }

        autoProcessHtml() {

            let intervalCallBack = setInterval(_Simplify, 500);

            function _Simplify() {
                if (document.readyState != "complete") {
                    console.log("简化网页以存储：等待加载结束");
                    return;
                }
                clearInterval(intervalCallBack);

                let ele = document.querySelector(".left_content");
                Tools.RemoveAllSiblings(ele);
                Tools.RemoveMatches(".position-fixed, .text-center, .collection_thumb_left");
                Tools.RemoveMatches(".btn, .btn-secondary, .btn-block, .xn-back, .my-3, .mx-auto");
                document.querySelector("div[isfirst='1'].message > p:last-child")?.remove();
                document.getElementById("collection_thumb")?.remove();
                document.getElementById("my-3")?.remove();
                document.querySelector("table.table.postlist.mb-0 > tbody > tr:last-child")?.remove();

                Tools.SetContentCenterAndLarge(ele)
                Tools.MakeBackgroundWhite(ele)
            }
        }
    }

    class Dida extends BasePattern{

        constructor() {
            super();
        }

        static IsMatch() {
            return window.location.href.search(/https:\/\/www\.dida365\.com\/.*/) == 0;
        }

        autoProcessHtml() {

            let intervalCallBack = setInterval(_Simplify, 500);

            function _Simplify() {
                if (document.readyState != "complete" || Tools.CountMatches("div.matrix-container>div>div[role=button]") != 4) {
                    console.log("简化网页以存储：等待加载结束");
                    return;
                }
                clearInterval(intervalCallBack);
                Tools.SetStylesForMatches("div.matrix-container>div.wrapperInner_1OPls", {gridTemplateRows : "repeat(3,minmax(185px,1fr))"});
                Tools.SetStylesForMatches("div.matrix-container>div>div[role=button]:nth-child(1)", {gridArea: "1 / 1 / 1 / 1"});  // 重要且紧急被覆盖
                Tools.SetStylesForMatches("div.matrix-container>div>div[role=button]:nth-child(2)", {gridArea: "1 / 2 / 4 / 2"});   // 重要不紧急占据整个第2列
                Tools.SetStylesForMatches("div.matrix-container>div>div[role=button]:nth-child(3)", {gridArea: "1 / 1 / 2 / 1"});   // 不重要紧急占一行
                Tools.SetStylesForMatches("div.matrix-container>div>div[role=button]:nth-child(4)", {gridArea: "2 / 1 / 4 / 1"});   // 不重要不紧急占二行
                document.querySelectorAll("span.duedate-today").forEach((el) => {
                    Tools.GetMatchingAncestors(el, "li").forEach((li) => {
                        li.style.backgroundColor = "#ff000052";
                    });
                });


                // ↓↓↓↓↓↓↓↓↓↓↓↓↓监视变化↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓
                let divObserve = document.getElementsByClassName('matrix-container')[0];
                Tools.ObserveDOM(divObserve, function(m){
                    document.querySelectorAll("span.project-hint").forEach((hint) => {
                        Tools.GetMatchingAncestors(hint, "li").forEach((li) => {
                            li.style.backgroundColor = "white";
                            if (Tools.ElementHasDescendant(li, "span.duedate-today")) {
                                li.style.backgroundColor = "#ff000052";
                            }
                        });
                    });
                })
            }
        }
    }

	// 南华早报
	class Scmp extends BasePattern{

        constructor() {
            super();
        }

        static IsMatch() {
            return window.location.href.search(/https:\/\/www\.scmp\.com\/.*/) == 0;
        }

        autoProcessHtml() {

            let intervalCallBack = setInterval(_Simplify, 500);

            function _Simplify() {
                if (document.readyState != "complete") {
                    console.log("简化网页以存储：等待加载结束");
                    return;
                }
                clearInterval(intervalCallBack);

                document.querySelectorAll('[data-qa="OpinionArticle-WidgetsBottom"]').forEach(x => x.remove())
				document.querySelectorAll('[data-qa="OpinionArticle-Left"]').forEach(x => x.remove())
                document.querySelectorAll('[data-qa="GeneralArticle-WidgetsBottom"]').forEach(x => x.remove())
				document.querySelectorAll('[data-qa="GeneralArticle-Left"]').forEach(x => x.remove())
				document.querySelectorAll('[data-qa="Component-renderMap-StyledDiv"]').forEach(x => x.remove())
				document.querySelectorAll('[data-qa="Component-Container"]').forEach(x => x.remove())
            }
        }
	}

	// 半岛
	class Aljazeera extends BasePattern{

        constructor() {
            super();
        }

        static IsMatch() {
            return window.location.href.search(/https:\/\/www\.aljazeera\.com\/.*/) == 0;
        }

        autoProcessHtml() {

            let intervalCallBack = setInterval(_Simplify, 500);

            function _Simplify() {
                if (document.readyState != "complete") {
                    console.log("简化网页以存储：等待加载结束");
                    return;
                }
                clearInterval(intervalCallBack);
				console.log("简化网页以存储：开始简化");

                document.querySelectorAll('[class="more-on"]').forEach(x => x.remove())
                document.querySelectorAll('[class="video-player-facade-container"]').forEach(x => x.remove())
				document.querySelectorAll('[id="article-newsletter-slot"]').forEach(x => x.remove())

				console.log("简化网页以存储：结束简化");
            }
        }
	}


    class ChatGPT extends BasePattern {
        constructor() {
            super();
        }

        static IsMatch() {
            return window.location.href.search(/https:\/\/chatgpt\.com\/.*/) == 0;
        }

        /// 处理流程：
        /// 1. 清理页面：移除不参与导出的固定浮层、边栏等冗余元素
        /// 2. 缓存已加载对话：遍历所有带 data-turn-id-container 属性的会话节点，直接克隆缓存已加载真实内容的节点
        /// 3. 懒加载未完成节点：对虚拟列表中的空占位节点，通过 scrollIntoView() 逐个滚动到视口触发懒加载，等待内容挂载后完成缓存
        /// 4. 循环收尾：重复加载流程直到所有会话节点都完成快照缓存
        /// 5. 静态化页面：用缓存的完整节点替换原页面的占位节点，将动态会话转为静态内容，支持浏览器扩展稳定保存整页
        async manualProcessHtml() {
            const REMOVE_ACTIONS = [
                () => document.getElementsByClassName("fixed top-1/2 z-20 -translate-y-1/2 inset-e-4")[0]?.remove(),
                () => document.getElementById("stage-slideover-sidebar")?.remove(),
                () => document.getElementById("page-header")?.remove(),
                () => document.getElementById("thread-bottom-container")?.remove()
            ];

            const CONTAINER_SELECTOR = 'div[data-turn-id-container]';
            const SECTION_SELECTOR = 'section[data-turn-id]';

            const state = {
                cache: new Map(),
                maxRounds: 10,
                scrollWaitMs: 1000,
                settleWaitMs: 350,
                perTurnTimeoutMs: 5000
            };

            function sleep(ms) {
                return new Promise(resolve => setTimeout(resolve, ms));
            }

            function removeExtraElements() {
                for (const fn of REMOVE_ACTIONS) {
                try {
                    fn();
                } catch (err) {
                    console.warn("[turn-cache] remove failed:", err);
                }
                }
            }

            function getContainers() {
                return Array.from(document.querySelectorAll(CONTAINER_SELECTOR));
            }

            function getTurnId(container) {
                if (!container || container.nodeType !== 1) return null;
                return (
                container.getAttribute("data-turn-id-container") ||
                container.querySelector(SECTION_SELECTOR)?.getAttribute("data-turn-id") ||
                null
                );
            }

            function getSection(container) {
                return container?.querySelector?.(SECTION_SELECTOR) || null;
            }

            function hasMeaningfulContent(section) {
                if (!section) return false;
                if (section.querySelector("[data-message-author-role]")) return true;
                if (section.querySelector("[data-conversation-screenshot-content]")) return true;
                if (section.children.length > 0) return true;
                if ((section.textContent || "").trim()) return true;
                return false;
            }

            function isLoadedTurn(container) {
                const section = getSection(container);
                if (!section) return false;
                if (hasMeaningfulContent(section)) return true;
                return false;
            }

            function snapshotTurn(container) {
                const turnId = getTurnId(container);
                if (!turnId) return false;
                if (!isLoadedTurn(container)) return false;

                state.cache.set(turnId, container.cloneNode(true));
                return true;
            }

            function collectVisibleTurns() {
                let added = 0;
                for (const container of getContainers()) {
                const turnId = getTurnId(container);
                if (!turnId) continue;
                const had = state.cache.has(turnId);
                const ok = snapshotTurn(container);
                if (ok && !had) added++;
                }
                return added;
            }

            function getAllTurnIds() {
                const ids = [];
                for (const container of getContainers()) {
                const turnId = getTurnId(container);
                if (turnId) ids.push(turnId);
                }
                return ids;
            }

            function getMissingTurnIds() {
                return getAllTurnIds().filter(id => !state.cache.has(id));
            }

            function findContainerByTurnId(turnId) {
                return document.querySelector(
                `${CONTAINER_SELECTOR}[data-turn-id-container="${CSS.escape(turnId)}"]`
                );
            }

            async function waitUntilLoaded(turnId, timeoutMs) {
                const start = Date.now();
                while (Date.now() - start < timeoutMs) {
                const container = findContainerByTurnId(turnId);
                if (container) {
                    snapshotTurn(container);
                    if (state.cache.has(turnId)) return true;
                }
                await sleep(120);
                }
                return false;
            }

            async function focusAndLoadTurn(turnId) {
                const container = findContainerByTurnId(turnId);
                if (!container) return false;

                container.scrollIntoView({
                block: "center",
                inline: "nearest",
                behavior: "auto"
                });

                await sleep(state.scrollWaitMs);
                collectVisibleTurns();

                if (state.cache.has(turnId)) return true;

                const ok = await waitUntilLoaded(turnId, state.perTurnTimeoutMs);
                await sleep(state.settleWaitMs);

                const containerAfter = findContainerByTurnId(turnId);
                if (containerAfter) snapshotTurn(containerAfter);

                return ok || state.cache.has(turnId);
            }

            function patchAllTurns() {
                let replaced = 0;
                for (const container of getContainers()) {
                const turnId = getTurnId(container);
                if (!turnId) continue;

                const cachedNode = state.cache.get(turnId);
                if (!cachedNode) continue;

                const replacement = cachedNode.cloneNode(true);
                replacement.setAttribute("data-is-intersecting", "true");

                if (container.outerHTML !== replacement.outerHTML) {
                    container.replaceWith(replacement);
                    replaced++;
                }
                }
                return replaced;
            }

            removeExtraElements();
            collectVisibleTurns();

            for (let round = 1; round <= state.maxRounds; round++) {
                let missingIds = getMissingTurnIds();
                console.log(`[turn-cache] round ${round}: cached ${state.cache.size}/${state.cache.size + missingIds.length}`);

                if (missingIds.length === 0) break;

                for (const turnId of missingIds) {
                console.log(`[turn-cache] loading ${turnId}`);
                await focusAndLoadTurn(turnId);
                }

                collectVisibleTurns();
                await sleep(500);

                missingIds = getMissingTurnIds();
                if (missingIds.length === 0) break;
            }

            const missingIds = getMissingTurnIds();
            if (missingIds.length > 0) {
                alert(`还有 ${missingIds.length} 个 turn 没缓存到，建议再执行一次函数。\n可在控制台查看：`, missingIds);
                console.log("[turn-cache] missing turn ids:", missingIds);
                return;
            }

            const replaced = patchAllTurns();
            console.log(`[turn-cache] done, cached ${state.cache.size} turns, replaced ${replaced} turns`);
            alert(`全部 turn 已缓存并替换完成，共 ${state.cache.size} 个。现在可以用扩展保存页面了。`);
        }
    }

    class Gemini extends BasePattern {
        constructor() {
            super();
        }
        static IsMatch() {
            return window.location.href.search(/https:\/\/gemini\.google\.com\/.*/) == 0;
        }
        manualProcessHtml() {
            document.querySelector("input-container").remove()
            document.querySelector("bard-sidenav").remove()
            document.querySelector("top-bar-actions").remove()
            document.querySelector('div[data-test-id="chat-app"]').remove()
        }
    }

    // 根据各种特征判断当前网页符合哪个Pattern
    function matchAutoPattern() {
        let classes = [CSDNPattern1, CnblogPattern1, JuejinPattern1, CodeProject, ZhihuDaily, ZhihuZhuanlan, EastMoney, V2EX, Weixin, WuAiPoJie, Kanxue, Dida, Scmp, Aljazeera];
        for (let i = 0; i < classes.length; i++) {
            const patternClass = classes[i];
            if (patternClass.IsMatch()) {
                return new patternClass();
            }
        }

        return undefined;
    }

    // 高亮选中文字
    function highLight() {
        var dr = window.getSelection().getRangeAt(0);
        var span = document.createElement("span");
        span.style.cssText = "background-color:#f4ff00";
        dr.surroundContents(span);
    }


    class DomOutLine {
        constructor(options) {
            this.id = Math.random().toString(36).replace(/[^a-z]+/g, '').substr(0, 5);
            this.pub = {};
            this.self = {
                opts: {
                    namespace: options.namespace || 'DomOutLine' + this.id,
                    borderWidth: options.borderWidth || 2,
                    onClick: options.onClick || false,
                    onStop: options.onStop || false,
                    filter: options.filter || false,
                    clickThenStop: options.clickThenStop != undefined ? options.clickThenStop : true,
                },
                keyCodes: {
                    BACKSPACE: 8,
                    ESC: 27,
                    DELETE: 46
                },
                active: false,
                initialized: false,
                elements: {}
            };
            this.updateOutlinePositionHandler = this._updateOutlinePosition.bind(this);
            this.stopOnEscapeHandler = this._stopOnEscape.bind(this);
            this.onClickHandler = this.onClick.bind(this);
        }


        _writeStylesheet(css) {
            let element = document.createElement('style');
            element.type = 'text/css';
            document.getElementsByTagName('head')[0].appendChild(element);

            if (element.styleSheet) {
                element.styleSheet.cssText = css; // IE
            } else {
                element.innerHTML = css; // Non-IE
            }
        }

        _initStylesheet() {
            if (this.self.initialized !== true) {
                let css = '' +
                    '.' + this.self.opts.namespace + ' {' +
                    '    background: #09c;' +
                    '    position: absolute;' +
                    '    z-index: 1000000;' +
                    '    opacity: 0.3;' +
                    '}' +
                    '.' + this.self.opts.namespace + '_label {' +
                    '    background: #09c;' +
                    '    border-radius: 2px;' +
                    '    color: #fff;' +
                    '    font: bold 12px/12px Helvetica, sans-serif;' +
                    '    padding: 4px 6px;' +
                    '    position: absolute;' +
                    '    text-shadow: 0 1px 1px rgba(0, 0, 0, 0.25);' +
                    '    z-index: 1000001;' +
                    '}';

                this._writeStylesheet(css);
                this.self.initialized = true;
            }
        }

        _createOutlineElements() {
            this.self.elements.label = Tools.CreateElement("div", this.self.opts.namespace + '_label', document.body);
            this.self.elements.body = Tools.CreateElement("div", this.self.opts.namespace, document.body);
        }

        _removeOutlineElements() {
            Object.values(this.self.elements).forEach((element) => {
                element?.remove?.();
            });
        }

        _compileLabelText(element, width, height) {
            let label = element.tagName.toLowerCase();
            if (element.id) {
                label += '#' + element.id;
            }
            if (element.className) {
                label += ('.' + String(element.className).trim().replace(/ /g, '.')).replace(/\.\.+/g, '.');
            }
            return label + ' (' + Math.round(width) + 'x' + Math.round(height) + ')';
        }

        _getScrollTop() {
            return window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
        }

        _updateOutlinePosition(e) {

            this.pub.element = undefined;
            this.pub.lastElement = undefined;
            let q = document.elementsFromPoint(e.clientX, e.clientY);
            for (let index = 0; index < q.length; index++) {
                if (typeof q[index].className == 'string' && q[index].className.indexOf(this.self.opts.namespace) == -1) {
                    this.pub.element = q[index];
                    break;
                }
            }
            if (this.pub.element === undefined) return;
            if (this.self.opts.filter) {
                if (!Tools.ElementMatches(this.pub.element, this.self.opts.filter)) {
                    return;
                }
            }
            //pub.element = e.target;
            this._drawSelectedElem();
        }

        _drawSelectedElem() {
            let b = this.self.opts.borderWidth;
            let scroll_top = this._getScrollTop();
            let pos = this.pub.element.getBoundingClientRect();
            let top = pos.top + scroll_top;

            let label_text = this._compileLabelText(this.pub.element, pos.width, pos.height);
            let label_top = Math.max(0, top - 20 - b, scroll_top);
            let label_left = Math.max(0, pos.left - b);

            Tools.SetStyles(this.self.elements.label, {
                top: label_top + "px",
                left: label_left + "px"
            });
            this.self.elements.label.textContent = label_text;
            Tools.SetStyles(this.self.elements.body, {
                top: (top - b) + "px",
                left: pos.left + "px",
                width: pos.width + "px",
                height: pos.height + "px"
            });
        }

        _stopOnEscape(e) {
            if (e.keyCode === this.self.keyCodes.ESC || e.keyCode === this.self.keyCodes.BACKSPACE || e.keyCode === this.self.keyCodes.DELETE) {
                this._stop();
                if(this.self.opts.onStop){
                    this.self.opts.onStop();
                }
            }

            return false;
        }

        _stop() {
            this.self.active = false;
            this._removeOutlineElements();
            document.body.removeEventListener('mousemove', this.updateOutlinePositionHandler);
            document.body.removeEventListener('keyup', this.stopOnEscapeHandler);
            if (this.self.opts.onClick) {
                document.body.removeEventListener('click', this.onClickHandler);
            }
        };

        selectParent() {
            if (this.pub.element !== undefined && this.pub.element !== null) {
                this.pub.lastElement = this.pub.element;
                this.pub.element = this.pub.element.parentElement;
                this._drawSelectedElem();
            }
        }

        selectChild() {
            if (this.pub.lastElement !== undefined) {
                this.pub.element = this.pub.lastElement;
                this.pub.lastElement = undefined;
                this._drawSelectedElem();
                return;
            }
            if (this.pub.element !== undefined && this.pub.element.childElementCount > 0) {
                this.pub.element = this.pub.element.children[0];
                this._drawSelectedElem();
            }
        }

        onClick(e, bStop = true) {
            if (this.self.opts.filter) {
                if (!Tools.ElementMatches(e.target, this.self.opts.filter)) {
                    return false;
                }
            }
            e.preventDefault();
            if (this.self.opts.clickThenStop == true) this._stop();
            this.self.opts.onClick(this.pub.element);

            return false;
        }

        start() {
            this._initStylesheet();
            if (this.self.active !== true) {
                this.self.active = true;
                this._createOutlineElements();

                document.body.addEventListener('mousemove', this.updateOutlinePositionHandler);
                document.body.addEventListener('keyup', this.stopOnEscapeHandler);
                if (this.self.opts.onClick) {
                    document.body.addEventListener('click', this.onClickHandler);
                }
            }
        }
    }

    class SelectElemFromBox{
        static active = false;

        constructor(options) {
            this.id = Math.random().toString(36).replace(/[^a-z]+/g, '').substr(0, 5);
            this.self = {
                opts: {
                    namespace: options.namespace || 'SelectElemFromBox' + this.id,
                },
                keyCodes: {
                    BACKSPACE: 8,
                    ESC: 27,
                    DELETE: 46
                },
                elements: {},
                overlapElements:[],
                context:null,
                originPt:null,
            };
            this.stopOnEscapeHandler = this._stopOnEscape.bind(this);
            this.onMouseDownHandler = this._onMouseDown.bind(this);
            this.onMouseUpHandler = this._onMouseUp.bind(this);
            this.onMouseMoveHandler = this._onMouseMove.bind(this);
            this.onScrollHandler = this._onScroll.bind(this);

            this.AABB = {
                collide: function (rect1, rect2) {
                    return !(
                        rect1.top > rect2.bottom ||
                        rect1.right < rect2.left ||
                        rect1.bottom < rect2.top ||
                        rect1.left > rect2.right
                    );
                },

                overlap:function(rect1, rect2){
                    return this.collide(rect1, rect2) && !this.inside(rect1, rect2) && !this.inside(rect2, rect1)
                },
                // rect2包含rect1
                inside: function (rect1, rect2) {
                    return (
                        ((rect2.top <= rect1.top) && (rect1.top <= rect2.bottom)) &&
                        ((rect2.top <= rect1.bottom) && (rect1.bottom <= rect2.bottom)) &&
                        ((rect2.left <= rect1.left) && (rect1.left <= rect2.right)) &&
                        ((rect2.left <= rect1.right) && (rect1.right <= rect2.right))
                    );
                }
            };
        }

        _drawSelection(e){
            this.self.context.strokeStyle = "#000";
            this.self.context.beginPath();
            this.self.context.rect(this.self.originPt.x, this.self.originPt.y, e.offsetX - this.self.originPt.x, e.offsetY - this.self.originPt.y);
            this.self.context.stroke();
        }


        _clear(){
          this.self.context.strokeStyle = "#fff";
          this.self.context.clearRect(0, 0, this.self.context.canvas.width, this.self.context.canvas.height);
        };

        _render(e){
            this._clear();
            this._drawSelection(e);
        }

        _createOutlineElements() {
            this.self.elements.body = Tools.CreateElement("div", this.self.opts.namespace, document.body);
            Tools.SetStyles(this.self.elements.body, {
                position: "absolute",
                left: "0",
                top: "0"
            });
            this.self.elements.canvas = Tools.CreateElement("canvas", this.self.opts.namespace + '_canvas', this.self.elements.body);
            this.self.context = this.self.elements.canvas.getContext('2d');

        }

        _removeOutlineElements() {
            Object.values(this.self.elements).forEach((element) => {
                element?.remove?.();
            });
        }

        _stopOnEscape(e) {
            if (e.keyCode === this.self.keyCodes.ESC) {
                this._stop();
            }

            return false;
        }

        _stop() {
            SelectElemFromBox.active = false;
            this._removeOutlineElements();
            document.body.removeEventListener('keyup', this.stopOnEscapeHandler);
            document.removeEventListener('scroll', this.onScrollHandler);
        };

        _onMouseDown(e){
            this.self.originPt = {x: e.offsetX, y: e.offsetY};
        }

        _onMouseUp(e){
            if(this.self.originPt){
                let selRect = new DOMRect(
                        Math.min(this.self.originPt.x, e.offsetX)
                      , Math.min(this.self.originPt.y, e.offsetY)
                      , Math.max(this.self.originPt.x, e.offsetX)-Math.min(this.self.originPt.x, e.offsetX)
                      , Math.max(this.self.originPt.y, e.offsetY)-Math.min(this.self.originPt.y, e.offsetY));
                let isTopDown = e.offsetY > this.self.originPt.y ? true : false;
                let parentElem = this._findRectInsideElem(selRect, window.document.body)
                this._deleteOverlapElem(selRect, parentElem, isTopDown)
                this._clear(e);
                this.self.overlapElements.forEach(e => e.remove());
                this.self.overlapElements = [];
                this.self.originPt = null;
                this.self.context.canvas.width = document.body.clientWidth;
                this.self.context.canvas.height = document.body.clientHeight;
            }
        }

        _onMouseMove(e){
            if(this.self.originPt){
                this._render(e);
            }
        }

        _onScroll(e){
            this.self.context.canvas.width = document.body.clientWidth;
            this.self.context.canvas.height = document.body.clientHeight;
        }

        _findRectInsideElem(rect, elem){
            if(elem.children){
                for (let i = 0; i < elem.children.length; i++) {
                    let childElem = elem.children[i];
                    let childElemRectRelativeToViewPoint = childElem.getBoundingClientRect();
                    let childElemRect = new DOMRect(
                        window.scrollX + childElemRectRelativeToViewPoint.left,
                        window.scrollY + childElemRectRelativeToViewPoint.top,
                        childElemRectRelativeToViewPoint.width,
                        childElemRectRelativeToViewPoint.height,
                    );
                    if(this.AABB.inside(rect, childElemRect)){
                        return this._findRectInsideElem(rect, childElem)
                    }
                }
                return elem;
            }
        }

        _deleteOverlapElem(rect, elem, isTopDown){
            if(elem.children){
                let parentRect = elem.getBoundingClientRect();
                for (let i = 0; i < elem.children.length; i++) {
                    let childElem = elem.children[i];
                    let childElemRectRelativeToViewPoint = childElem.getBoundingClientRect();
                    // 避免一次删除过大的元素，一般这种元素不是想删除的
                    if (childElemRectRelativeToViewPoint.height > 0.8*parentRect.height) continue;
                    let childElemRect = new DOMRect(
                        window.scrollX + childElemRectRelativeToViewPoint.left,
                        window.scrollY + childElemRectRelativeToViewPoint.top,
                        childElemRectRelativeToViewPoint.width,
                        childElemRectRelativeToViewPoint.height,
                    );
                    if (isTopDown==true && childElemRect.top < rect.top
                        || isTopDown==false && childElemRect.bottom > rect.bottom) continue;
                    if (this.AABB.overlap(rect, childElemRect) || this.AABB.inside(childElemRect, rect)){
                        this.self.overlapElements.push(childElem)
                    }
                }
            }
        }

        start(){
            if (SelectElemFromBox.active !== true) {
                SelectElemFromBox.active = true;
                this._createOutlineElements();
                document.body.addEventListener('keyup', this.stopOnEscapeHandler);
                document.addEventListener('scroll', this.onScrollHandler);
                this.self.context.canvas.addEventListener('mousedown', this.onMouseDownHandler);
                this.self.context.canvas.addEventListener('mouseup', this.onMouseUpHandler);
                this.self.context.canvas.addEventListener('mousemove', this.onMouseMoveHandler);
            }
        }
    }

    // 简化选中元素
    function simplifyElem() {
        let myDomOutline = new DomOutLine({
            onClick: (ele) => {
                Tools.RemoveAllSiblings(ele);
                Tools.SetContentCenterAndLarge(ele);
                Tools.MakeBackgroundWhite(ele);
                hotkeys.deleteScope('simplifyElemHotkey');
            },
            clickThenStop: true,
        });
        hotkeys('up,down,enter', 'simplifyElemHotkey', function (event, handler) {
            event.preventDefault();
            switch (handler.key) {
                case "up":
                    myDomOutline.selectParent();
                    break;
                case "down":
                    myDomOutline.selectChild();
                    break;
                case "enter":
                    myDomOutline.onClick(event);
                    break;
            }
        });
        hotkeys.setScope('simplifyElemHotkey');

        // Start outline:
        myDomOutline.start();
    }
    // 删除选中元素
    function deleteElem() {

        let myDomOutline = new DomOutLine({
            onClick: (ele) => {
                ele.remove();
            },
            onStop: (ele) => {
                hotkeys.deleteScope('deleteElemHotkey');
            },
            clickThenStop: false,
        });

        hotkeys('up,down,enter', 'deleteElemHotkey', function (event, handler) {
            event.preventDefault();
            switch (handler.key) {
                case "up":
                    myDomOutline.selectParent();
                    break;
                case "down":
                    myDomOutline.selectChild();
                    break;
                case "enter":
                    myDomOutline.onClick(event);
                    break;
            }
        });
        hotkeys.setScope('deleteElemHotkey');
        myDomOutline.start();
    }

    // 框选删除选中元素
    function selectBoxDeleteElem(){
        let myselectBox = new SelectElemFromBox({

        });
        SelectElemFromBox.active = false;
        myselectBox.start();
    }

    // 延迟，靠手动点击快捷键触发简化页面
    function delayAutoSimplifyElem() {
        let classes = [WuAiPoJie, SMZDM, ChatGPT, Gemini];
        for (let i = 0; i < classes.length; i++) {
            const patternClass = classes[i];
            if (patternClass.IsMatch()) {
                new patternClass().manualProcessHtml();
            }
        }
    }


    // 编辑网页
    function editHtml() {
        document.body.contentEditable = "true";
        let handler = function (e) {
            let isAltPressed = !!(e.altKey || (typeof e.getModifierState === "function" && e.getModifierState("Alt")));
            let isX = e.code === "KeyX" || e.key === "x" || e.key === "X";
            if (isAltPressed && isX) {
                document.body.contentEditable = "false";
                document.removeEventListener("keydown", handler, true);
                if (e.preventDefault) e.preventDefault();
                if (e.stopPropagation) e.stopPropagation();
                Tools.ShowHotkeyToast("Alt+X：退出编辑");
            }
        };
        document.addEventListener("keydown", handler, true)
    }

    // 基本流程
    let pattern = matchAutoPattern();
    if (pattern) pattern.autoProcessHtml();

    // 注册键盘消息
    document.querySelectorAll('[accesskey]').forEach((el) => el.setAttribute('accesskey', ''));  // 禁用所有的accesskey，以免和hotkey冲突
    hotkeys('alt+q,alt+w,alt+z,alt+a,alt+s,alt+x,ctrl+`', 'all', function (event, handler) {
        switch (handler.key) {
            case "alt+q":
                Tools.ShowHotkeyToast("Alt+Q：简化元素（↑↓选择，Enter确认）");
                simplifyElem();
                break;
            case "alt+w":
                Tools.ShowHotkeyToast("Alt+W：删除元素（↑↓选择，Enter删除，Esc退出）");
                deleteElem();
                break;
            case "alt+z":
                Tools.ShowHotkeyToast("Alt+Z：框选删除（拖拽框选，Esc退出）");
                selectBoxDeleteElem();
                break;
            case "alt+a":
                Tools.ShowHotkeyToast("Alt+A：手动触发简化");
                delayAutoSimplifyElem();
                break;
            case "alt+x":
                Tools.ShowHotkeyToast("Alt+X：进入编辑（Alt+X退出）");
                editHtml();
                break;
            case "ctrl+`":
                Tools.ShowHotkeyToast("Ctrl+`：高亮选中文字");
                highLight();
                break;
        }
    });

}());
