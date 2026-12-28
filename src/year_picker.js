const YEAR_PICKER_LABELS = {
    clear: 'Clear',
    clearSelection: 'Clear selection',
    previous: 'Previous decade',
    next: 'Next decade',
    year: 'Year {year}'
};

const YEAR_PICKER_INPUT_NAME = 'Year picker input';

function describeYearInput(input) {
    input.setAttribute('aria-haspopup', 'true');
    input.setAttribute('role', 'combobox');
    // null on a hidden input, missing on what is no field
    const hasLabel = input.labels && input.labels.length;
    if (!hasLabel && !input.hasAttribute('aria-label') && !input.hasAttribute('aria-labelledby')) {
        input.setAttribute('aria-label', YEAR_PICKER_INPUT_NAME);
    }
}

function bindYearInput(input, picker) {
    unbindYearInput(input);
    input._yearPickerHandler = function(e) {
        e.preventDefault();
        e.stopPropagation();
        picker.showPicker(input);
    };
    input.addEventListener('click', input._yearPickerHandler);
    input.addEventListener('touchstart', input._yearPickerHandler, { passive: false });
    input._yearPickerKeyHandler = function(e) {
        if (e.key === 'Enter' && e.repeat) {
            // the Enter that picked a year, still held, would submit the form
            e.preventDefault();
        }
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            picker.showPicker(input);
            picker.tabStop().focus();
        }
    };
    input.addEventListener('keydown', input._yearPickerKeyHandler);
    input._yearPickerInputHandler = function() {
        if (picker.isVisible && picker.currentInput === input) {
            picker.showPicker(input);
        }
    };
    input.addEventListener('input', input._yearPickerInputHandler);
}

function unbindYearInput(input) {
    input.removeEventListener('click', input._yearPickerHandler);
    input.removeEventListener('touchstart', input._yearPickerHandler);
    input.removeEventListener('keydown', input._yearPickerKeyHandler);
    input.removeEventListener('input', input._yearPickerInputHandler);
}

class YearPicker {
    constructor(options = {}) {
        this.currentInput = null;
        this.currentDecadeStart = null;
        this.minYear = 1900;
        this.maxYear = 2100;
        this.isVisible = false;
        this.dropdownId = options.dropdownId || 'year-picker-dropdown';
        this.dropdown = null; // Lazy initialization
        this.manualZIndex = '';
        this.inputWatch = new MutationObserver(() => {
            if (!this.currentInput.isConnected) {
                this.hidePicker();
            }
        });

        this.init();
    }

    createDropdown() {
        const dropdown = document.createElement('div');
        dropdown.id = this.dropdownId;
        dropdown.className = 'year-picker-dropdown';
        dropdown.style.display = 'none';
        dropdown.setAttribute('aria-hidden', 'true');
        dropdown.innerHTML = `
            <div class="year-picker-header">
                <button class="year-picker-nav prev" type="button">&lt;</button>
                <span class="year-picker-range" role="status" aria-live="polite"></span>
                <button class="year-picker-nav next" type="button">&gt;</button>
            </div>
            <div class="year-picker-grid" role="grid"></div>
            <div class="year-picker-footer">
                <button class="year-picker-clear" type="button"></button>
            </div>
        `;
        this.dropdown = dropdown;
        this.rangeSpan = this.dropdown.querySelector('.year-picker-range');
        this.grid = this.dropdown.querySelector('.year-picker-grid');
        this.prevBtn = this.dropdown.querySelector('.year-picker-nav.prev');
        this.nextBtn = this.dropdown.querySelector('.year-picker-nav.next');
        this.clearBtn = this.dropdown.querySelector('.year-picker-clear');

        this.bindNavigationEvents();
    }

    init() {
        this.bindGlobalEvents();
        this.initializeInputs();
    }

    initializeInputs() {
        const inputs = document.querySelectorAll('.year-picker-input');
        inputs.forEach(input => {
            describeYearInput(input);
            bindYearInput(input, this);
        });
    }

    bindGlobalEvents() {
        const hideOnOutsideInteraction = (e) => {
            if (this.isVisible && 
                this.dropdown && 
                !this.dropdown.contains(e.target) && 
                !e.target.classList.contains('year-picker-input')) {
                this.hidePicker();
            }
        };

        document.addEventListener('click', hideOnOutsideInteraction);
        document.addEventListener('touchstart', hideOnOutsideInteraction, { passive: false });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.dropdown && (this.isVisible || e.repeat)) {
                if (this.isInContainer()) {
                    // the same Escape, still held too, would close the dialog around it
                    e.preventDefault();
                }
                this.hidePicker();
            }
        });

        // `close` and an element's `scroll` do not bubble: caught on the way down
        document.addEventListener('close', (e) => {
            if (this.isVisible && e.target.contains(this.dropdown)) {
                this.hidePicker();
            }
        }, true);
        const followInput = () => {
            if (this.isVisible && this.isInContainer()) {
                this.positionInContainer(this.currentInput);
            }
        };
        document.addEventListener('scroll', followInput, true);
        window.addEventListener('resize', followInput);
    }

    // `click` alone: a tap fires it too, so a `touchstart` beside it acts twice
    bindNavigationEvents() {
        const navigate = (direction) => (e) => {
            e.stopPropagation();
            this.navigateDecade(direction);
        };
        this.prevBtn.addEventListener('click', navigate(-12));
        this.nextBtn.addEventListener('click', navigate(12));
        this.clearBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.clearValue();
        });
    }

    showPicker(input) {
        if (!this.dropdown) {
            this.createDropdown();
        }

        this.currentInput = input;
        this.mountDropdown(input);
        this.setLabels(input);
        this.minYear = parseInt(input.dataset.minYear) || 1900;
        this.maxYear = parseInt(input.dataset.maxYear) || 2100;
        const wantedYear = parseInt(input.value) || new Date().getFullYear();
        // a text half typed is out of range, on a page with no year to pick
        const shownYear = Math.max(this.minYear, Math.min(wantedYear, this.maxYear));

        this.currentDecadeStart = Math.floor(shownYear / 12) * 12;
        this.positionDropdown(input);
        this.renderYears();
        this.updateClearButton();
        this.dropdown.style.display = 'block';
        this.dropdown.setAttribute('aria-hidden', 'false');
        this.isVisible = true;
        this.inputWatch.observe(document, { childList: true, subtree: true });
        if (this.isInContainer()) {
            // again, now that the dropdown has a size to measure
            this.positionInContainer(input);
        }
    }

    mountDropdown(input) {
        const container = input._yearPickerContainer || document.body;
        if (this.dropdown.parentElement !== container) {
            container.appendChild(this.dropdown);
        }
    }

    setLabels(input) {
        this.labels = { ...YEAR_PICKER_LABELS };
        Object.entries(input._yearPickerLabels || {}).forEach(([name, label]) => {
            // a missing data attribute reads as undefined, or as null
            if (label !== undefined && label !== null) {
                this.labels[name] = label;
            }
        });
        this.prevBtn.setAttribute('aria-label', this.labels.previous);
        this.nextBtn.setAttribute('aria-label', this.labels.next);
        this.clearBtn.setAttribute('aria-label', this.labels.clearSelection);
    }

    isInContainer() {
        return this.dropdown.isConnected && this.dropdown.parentElement !== document.body;
    }

    hidePicker() {
        if (this.dropdown) {
            // the keyboard's focus alone: after a tap it would open a phone's keyboard
            if (this.dropdown.querySelector(':focus-visible')) {
                this.currentInput.focus();
            }
            this.dropdown.style.display = 'none';
            this.dropdown.setAttribute('aria-hidden', 'true');
        }
        this.isVisible = false;
        this.inputWatch.disconnect();
        this.currentInput = null;
    }

    positionDropdown(input) {
        if (this.isInContainer()) {
            this.setModalZIndex(input);
            this.positionInContainer(input);
            return;
        }

        const rect = input.getBoundingClientRect();
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
        const modal = this.findParentModal(input);
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight;

        // Use fixed positioning for modals, absolute for others
        if (modal) {
            this.dropdown.style.position = 'fixed';
            this.dropdown.style.left = Math.max(10, rect.left) + 'px'; // Ensure left padding
            let topPosition = rect.bottom + 8;
            const dropdownHeight = this.dropdown.scrollHeight || 300; // Estimate height if not yet rendered
            const spaceBelow = viewportHeight - rect.bottom;
            const spaceAbove = rect.top;

            // Reposition above if not enough space below
            if (spaceBelow < dropdownHeight && spaceAbove > dropdownHeight) {
                this.dropdown.style.top = Math.max(10, rect.top - dropdownHeight - 8) + 'px';
                this.dropdown.setAttribute('data-positioned-above', 'true');
            } else {
                this.dropdown.style.top = topPosition + 'px';
                this.dropdown.removeAttribute('data-positioned-above');
            }
        } else {
            this.dropdown.style.position = 'absolute';
            this.dropdown.style.left = (rect.left + scrollLeft) + 'px';
            let topPosition = (rect.bottom + scrollTop + 8);
            const dropdownHeight = this.dropdown.scrollHeight || 300;
            const spaceBelow = viewportHeight - (rect.bottom + scrollTop);
            const spaceAbove = rect.top + scrollTop;

            if (spaceBelow < dropdownHeight && spaceAbove > dropdownHeight) {
                this.dropdown.style.top = Math.max(10, rect.top + scrollTop - dropdownHeight - 8) + 'px';
                this.dropdown.setAttribute('data-positioned-above', 'true');
            } else {
                this.dropdown.style.top = topPosition + 'px';
                this.dropdown.removeAttribute('data-positioned-above');
            }
        }

        this.setModalZIndex(input, modal);
        this.adjustPositionIfNeeded();
    }

    // Fixed, so that a scrolling container does not cut the dropdown
    positionInContainer(input) {
        this.dropdown.style.position = 'fixed';

        const field = input.getBoundingClientRect();
        const frame = this.fixedFrame();
        const width = this.dropdown.offsetWidth * frame.scaleX;
        const height = this.dropdown.offsetHeight * frame.scaleY;
        const lowestTop = window.innerHeight - height;
        const above = field.top - height - 8;
        const below = field.bottom + 8;
        const isAbove = below > lowestTop && above >= 0;
        const top = isAbove ? above : Math.max(0, Math.min(below, lowestTop));
        const left = Math.max(10, Math.min(field.left, window.innerWidth - width - 10));

        this.dropdown.style.top = (top - frame.top) / frame.scaleY + 'px';
        this.dropdown.style.left = (left - frame.left) / frame.scaleX + 'px';
        if (isAbove) {
            this.dropdown.setAttribute('data-positioned-above', 'true');
        } else {
            this.dropdown.removeAttribute('data-positioned-above');
        }
    }

    // A transformed ancestor, not the window, holds a fixed box: where its corner is on
    // the screen, and how many screen pixels one of its own takes
    fixedFrame() {
        const probe = document.createElement('div');
        probe.style.cssText = 'all: initial; position: fixed; top: 0; left: 0; width: 100px; height: 100px; visibility: hidden';
        this.dropdown.parentElement.appendChild(probe);
        const rect = probe.getBoundingClientRect();
        probe.remove();
        return { top: rect.top, left: rect.left, scaleX: rect.width / 100, scaleY: rect.height / 100 };
    }

    setModalZIndex(input, modal = null) {
        if (!modal) {
            modal = this.findParentModal(input);
        }

        if (modal) {
            const modalZIndex = this.getElementZIndex(modal);
            let dropdownZIndex = Math.max(modalZIndex + 10, 10001);
            this.dropdown.setAttribute('data-in-modal', 'true');
            this.dropdown.setAttribute('data-modal-z-index', dropdownZIndex);
            this.dropdown.style.zIndex = dropdownZIndex;
        } else {
            this.dropdown.removeAttribute('data-in-modal');
            this.dropdown.removeAttribute('data-modal-z-index');
            this.dropdown.style.zIndex = '10000';
        }
        this.applyManualZIndex(input);
    }

    // The field's own, else the one set for them all
    applyManualZIndex(input) {
        const zIndex = '_yearPickerZIndex' in input ? input._yearPickerZIndex : this.manualZIndex;
        if (zIndex === '') {
            this.dropdown.removeAttribute('data-manual-z-index');
            return;
        }
        this.dropdown.style.zIndex = zIndex;
        this.dropdown.setAttribute('data-manual-z-index', zIndex);
    }

    refreshZIndex() {
        if (this.isVisible) {
            this.setModalZIndex(this.currentInput);
        }
    }

    adjustPositionIfNeeded() {
        const rect = this.dropdown.getBoundingClientRect();
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight;

        // Horizontal adjustment
        if (rect.right > viewportWidth) {
            const overflow = rect.right - viewportWidth;
            const currentLeft = parseInt(this.dropdown.style.left);
            this.dropdown.style.left = Math.max(10, currentLeft - overflow - 10) + 'px';
        }

        if (rect.left < 0) {
            this.dropdown.style.left = '10px';
        }

        // Vertical adjustment
        if (rect.bottom > viewportHeight) {
            const inputRect = this.currentInput.getBoundingClientRect();
            const dropdownHeight = rect.height;
            if (this.dropdown.style.position === 'fixed') {
                this.dropdown.style.top = Math.max(10, inputRect.top - dropdownHeight - 8) + 'px';
            } else {
                const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
                this.dropdown.style.top = Math.max(10, inputRect.top + scrollTop - dropdownHeight - 8) + 'px';
            }
            this.dropdown.setAttribute('data-positioned-above', 'true');
        }
    }

    findParentModal(element) {
        let parent = element.parentElement;

        while (parent && parent !== document.body) {
            const computedStyle = window.getComputedStyle(parent);
            const {position, zIndex} = computedStyle;

            if (
                parent.classList.contains('modal') ||
                parent.classList.contains('modal-dialog') ||
                (position === 'fixed' && (
                    parent.classList.contains('modal') ||
                    parent.classList.contains('dialog') ||
                    parent.classList.contains('popup') ||
                    parent.classList.contains('overlay') ||
                    parent.classList.contains('MuiModal-root') ||
                    parent.classList.contains('MuiDialog-root') ||
                    parent.classList.contains('fixed') && parent.classList.contains('inset-0')
                )) ||
                (position === 'fixed' && parseInt(zIndex) > 100)
            ) {
                return parent;
            }
            parent = parent.parentElement;
        }
        return null;
    }

    getElementZIndex(element) {
        const {zIndex} = window.getComputedStyle(element);
        return zIndex === 'auto' ? 0 : parseInt(zIndex) || 0;
    }

    navigateDecade(direction) {
        this.currentDecadeStart += direction;

        if (this.currentDecadeStart < this.minYear - 11) {
            this.currentDecadeStart = Math.floor(this.minYear / 12) * 12;
        }
        if (this.currentDecadeStart > this.maxYear) {
            this.currentDecadeStart = Math.floor(this.maxYear / 12) * 12;
        }

        const pressed = document.activeElement;
        this.renderYears();
        if (pressed.disabled) {
            // a step disabled at either end loses the focus
            this.tabStop().focus();
        }
    }

    renderYears() {
        const selectedYear = parseInt(this.currentInput.value);
        const thisYear = new Date().getFullYear();
        this.grid.innerHTML = '';
        const endYear = this.currentDecadeStart + 11;
        const displayStart = Math.max(this.currentDecadeStart, this.minYear);
        const displayEnd = Math.min(endYear, this.maxYear);

        this.rangeSpan.textContent = `${displayStart}-${displayEnd}`;
        this.prevBtn.disabled = this.currentDecadeStart <= Math.floor(this.minYear / 12) * 12;
        this.nextBtn.disabled = this.currentDecadeStart >= Math.floor(this.maxYear / 12) * 12;

        for (let year = this.currentDecadeStart; year <= endYear; year++) {
            const yearDiv = document.createElement('div');
            yearDiv.className = 'year-item';
            yearDiv.textContent = year;
            yearDiv.setAttribute('role', 'gridcell');
            yearDiv.setAttribute('aria-label', this.labels.year.replace('{year}', year));

            if (year === selectedYear) {
                yearDiv.classList.add('selected');
                yearDiv.setAttribute('aria-selected', 'true');
            }
            if (year === thisYear) {
                yearDiv.setAttribute('aria-current', 'date');
            }

            if (year < this.minYear || year > this.maxYear) {
                yearDiv.classList.add('disabled');
                yearDiv.setAttribute('aria-disabled', 'true');
            } else {
                yearDiv.classList.add('selectable');
                yearDiv.tabIndex = -1;
                yearDiv.addEventListener('click', () => this.selectYear(year));
                yearDiv.addEventListener('keydown', (e) => this.onYearKeydown(e, year));
            }
            this.grid.appendChild(yearDiv);
        }
        this.tabStop().tabIndex = 0;
    }

    // The one year of a page that Tab reaches; the arrows reach the others
    tabStop() {
        return this.grid.querySelector('.selectable.selected')
            || this.grid.querySelector('.selectable[aria-current]')
            || this.grid.querySelector('.selectable');
    }

    onYearKeydown(e, year) {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (!e.repeat) {
                // held on a step, the key goes on to the year the last page hands the focus
                this.selectYear(year);
            }
            return;
        }

        // as many as the stylesheet draws at this width
        const columns = getComputedStyle(this.grid).gridTemplateColumns.split(' ').length;
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[e.key];
        if (step) {
            e.preventDefault();
            this.focusYear(year + step);
        }
    }

    focusYear(year) {
        if (year < this.minYear || year > this.maxYear) {
            return;
        }

        const decadeStart = Math.floor(year / 12) * 12;
        if (decadeStart !== this.currentDecadeStart) {
            this.currentDecadeStart = decadeStart;
            this.renderYears();
        }
        this.grid.querySelector('[tabindex="0"]').tabIndex = -1;
        const cell = this.grid.children[year - decadeStart];
        cell.tabIndex = 0;
        cell.focus();
    }

    selectYear(year) {
        if (this.currentInput) {
            this.currentInput.value = year;
            this.currentInput.classList.add('year-picker-has-value');
            const changeEvent = new Event('change', { bubbles: true });
            this.currentInput.dispatchEvent(changeEvent);
            const yearSelectEvent = new CustomEvent('yearSelected', { 
                bubbles: true, 
                detail: { year: year, input: this.currentInput } 
            });
            this.currentInput.dispatchEvent(yearSelectEvent);
        }
        this.hidePicker();
    }

    clearValue() {
        if (this.currentInput) {
            const oldValue = this.currentInput.value;
            this.currentInput.value = '';
            this.currentInput.classList.remove('year-picker-has-value');
            const changeEvent = new Event('change', { bubbles: true });
            this.currentInput.dispatchEvent(changeEvent);
            const yearClearEvent = new CustomEvent('yearCleared', { 
                bubbles: true, 
                detail: { oldValue: oldValue, input: this.currentInput } 
            });
            this.currentInput.dispatchEvent(yearClearEvent);
        }
        this.hidePicker();
    }

    updateClearButton() {
        if (this.currentInput && this.currentInput.value) {
            this.clearBtn.style.display = 'inline-block';
            this.clearBtn.textContent = `${this.labels.clear} (${this.currentInput.value})`;
        } else {
            this.clearBtn.style.display = 'none';
        }
    }
}

document.addEventListener('DOMContentLoaded', function() {
    if (!window.yearPicker) {
        window.yearPicker = new YearPicker();
    }
});

function attachYearPicker(inputs, options) {
    if (!window.yearPicker) {
        window.yearPicker = new YearPicker();
    }

    inputs.forEach(input => {
        input.classList.add('year-picker-input');
        describeYearInput(input);

        if (options.minYear) {
            input.dataset.minYear = options.minYear;
        }
        if (options.maxYear) {
            input.dataset.maxYear = options.maxYear;
        }
        if (options.defaultYear) {
            input.value = options.defaultYear;
        }
        if (options.container) {
            input._yearPickerContainer = options.container;
        }
        if (options.labels) {
            input._yearPickerLabels = options.labels;
        }

        bindYearInput(input, window.yearPicker);
    });

    return window.yearPicker;
}

window.initYearPicker = function(fieldClass, options = {}) {
    const inputs = document.getElementsByClassName(fieldClass);
    if (!inputs.length) {
        console.warn(`Year picker: No elements with class '${fieldClass}' found`);
        return null;
    }

    return attachYearPicker(Array.from(inputs), options);
};

window.addYearPicker = function(selector, options = {}) {
    return Array.from(document.querySelectorAll(selector), input => attachYearPicker([input], options));
};

window.removeYearPicker = function(fieldId) {
    const input = document.getElementById(fieldId);
    if (input && input._yearPickerHandler) {
        unbindYearInput(input);
        input.classList.remove('year-picker-input');
        input.removeAttribute('aria-haspopup');
        input.removeAttribute('role');
        if (input.getAttribute('aria-label') === YEAR_PICKER_INPUT_NAME) {
            input.removeAttribute('aria-label');
        }
        delete input._yearPickerHandler;
        delete input._yearPickerKeyHandler;
        delete input._yearPickerInputHandler;
        delete input._yearPickerContainer;
        delete input._yearPickerLabels;
        delete input._yearPickerZIndex;
    }
};

window.initYearPickerForModal = function(fieldId, options = {}) {
    const input = document.getElementById(fieldId);
    if (!input) {
        console.warn(`Year picker: No element with id '${fieldId}' found`);
        return null;
    }

    const picker = attachYearPicker([input], options);
    if (options.zIndex !== undefined) {
        input._yearPickerZIndex = options.zIndex;
        picker.refreshZIndex();
    }

    return picker;
};

window.setYearPickerZIndex = function(zIndex = 10001) {
    if (window.yearPicker) {
        window.yearPicker.manualZIndex = zIndex;
        window.yearPicker.refreshZIndex();
    }
};

window.updateYearPicker = function(fieldId, options = {}) {
    const input = document.getElementById(fieldId);
    if (input) {
        if (options.minYear !== undefined) {
            input.dataset.minYear = options.minYear;
        }
        if (options.maxYear !== undefined) {
            input.dataset.maxYear = options.maxYear;
        }
        if (options.value !== undefined) {
            input.value = options.value;
        }
        if (options.zIndex !== undefined && window.yearPicker) {
            input._yearPickerZIndex = options.zIndex;
            window.yearPicker.refreshZIndex();
        }
    }
};

window.clearYearPicker = function(fieldId) {
    const input = document.getElementById(fieldId);
    if (input && window.yearPicker) {
        const oldValue = input.value;
        input.value = '';
        input.classList.remove('year-picker-has-value');
        const changeEvent = new Event('change', { bubbles: true });
        input.dispatchEvent(changeEvent);
        const yearClearEvent = new CustomEvent('yearCleared', {
            bubbles: true,
            detail: { oldValue: oldValue, input: input }
        });
        input.dispatchEvent(yearClearEvent);
    }
};

window.hasYearPickerValue = function(fieldId) {
    const input = document.getElementById(fieldId);
    return input ? !!input.value : false;
};

window.getYearPickerValue = function(fieldId) {
    const input = document.getElementById(fieldId);
    return input ? input.value : null;
};

window.setYearPickerValue = function(fieldId, year) {
    const input = document.getElementById(fieldId);
    if (input) {
        const oldValue = input.value;
        input.value = year;
        if (year) {
            input.classList.add('year-picker-has-value');
        } else {
            input.classList.remove('year-picker-has-value');
        }
        const changeEvent = new Event('change', { bubbles: true });
        input.dispatchEvent(changeEvent);
        if (year) {
            const yearSelectEvent = new CustomEvent('yearSelected', {
                bubbles: true,
                detail: { year: year, input: input, programmatic: true }
            });
            input.dispatchEvent(yearSelectEvent);
        } else {
            const yearClearEvent = new CustomEvent('yearCleared', {
                bubbles: true,
                detail: { oldValue: oldValue, input: input, programmatic: true }
            });
            input.dispatchEvent(yearClearEvent);
        }
    }
};

window.resetYearPickerPositioning = function() {
    if (!window.yearPicker) {
        return;
    }

    window.yearPicker.manualZIndex = '';
    document.querySelectorAll('.year-picker-input').forEach(input => {
        delete input._yearPickerZIndex;
    });
    if (window.yearPicker.dropdown) {
        window.yearPicker.dropdown.classList.remove('force-front');
    }
    if (window.yearPicker.currentInput) {
        window.yearPicker.positionDropdown(window.yearPicker.currentInput);
    }
};
