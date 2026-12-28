# YearPicker

A modern, lightweight JavaScript year picker component designed for Django input fields. Features a clean dropdown interface with decade navigation, customizable year ranges, and full modal support.

## Features

- **Clean UI**: Modern dropdown interface with decade-based navigation (12 years per view)
- **Modal Compatible**: Intelligent z-index handling and positioning for modals
- **Customizable Ranges**: Set minimum and maximum year constraints
- **Responsive Design**: Mobile-friendly with adaptive layouts
- **Django Integration**: Designed specifically for Django forms and input fields
- **Event System**: Custom events for form integration and validation
- **Accessibility**: Keyboard navigation and screen reader support
- **Auto-positioning**: Smart dropdown positioning that adjusts to viewport boundaries
- **Zero Dependencies**: Pure vanilla JavaScript implementation

## Project Structure

```
year_picker/
├── src/
│   ├── year_picker.js      # Source JavaScript
│   └── year_picker.css     # Source CSS
├── dist/
│   ├── year_picker.min.js  # Minified JavaScript
│   ├── year_picker.min.js.map
│   └── year_picker.min.css # Minified CSS
├── examples/
│   ├── basic_example.html  # Basic usage example
│   ├── dialog_example.html # Inside a <dialog>, with labels and a theme
│   └── django_example.html # Django integration
├── package.json
├── README.md
├── LICENSE
└── .gitignore
```

## Installation

### Option 1: Direct Download

1. Download the files from the `dist/` directory
2. Copy to your Django static files directory:
   ```
   static/
   ├── css/
   │   └── year_picker.min.css
   └── js/
       └── year_picker.min.js
   ```

3. Include in your template:
   ```html
   {% load static %}
   <link rel="stylesheet" href="{% static 'css/year_picker.min.css' %}">
   <script src="{% static 'js/year_picker.min.js' %}"></script>
   ```

### Option 2: Development Version

Use the source files from `src/` for development:

```html
{% load static %}
<link rel="stylesheet" href="{% static 'css/year_picker.css' %}">
<script src="{% static 'js/year_picker.js' %}"></script>
```

### Option 3: NPM (Future)

```bash
npm install django-year_picker
```

## Basic Usage

### HTML Setup

Add the `year-picker-input` class to any input field:

```html
<input type="text" id="year-field" class="year-picker-input" 
       data-min-year="1950" data-max-year="2030" placeholder="Select year">
```

The year picker will automatically initialize when the page loads.

### Django Forms Integration

```python
# forms.py
from django import forms

class MyForm(forms.Form):
    birth_year = forms.CharField(
        max_length=4,
        widget=forms.TextInput(attrs={
            'class': 'form-control year-picker-input',
            'data-min-year': '1900',
            'data-max-year': '2023',
            'placeholder': 'Select birth year'
        })
    )
```

## Configuration Options

### Data Attributes

Configure individual fields using HTML data attributes:

- `data-min-year`: Minimum selectable year (default: 1900)
- `data-max-year`: Maximum selectable year (default: 2100)

```html
<input type="text" class="year-picker-input" 
       data-min-year="2000" 
       data-max-year="2050">
```

### Options

`initYearPicker`, `addYearPicker` and `initYearPickerForModal` take these, each optional:

| Option | Default | Meaning |
|---|---|---|
| `minYear`, `maxYear` | 1900, 2100 | The selectable range |
| `defaultYear` | none | The value the field starts with |
| `container` | `document.body` | The element the dropdown is appended to |
| `labels` | English | The dropdown's words |

#### `container`

An open modal `<dialog>` covers anything on `<body>`. Pass an element inside
the dialog, and the dropdown opens over its backdrop and follows its field when the dialog
scrolls. Escape then closes the dropdown and leaves the dialog open. The dropdown goes last
in its container: with the field's own box, Tab goes from the field to the dropdown, not
past every other field first:

```javascript
initYearPicker('my-year-field', {
    container: document.querySelector('#my-dialog .my-field')
});
```

#### `labels`

Give any of them; the others, and one that is `undefined` or `null`, stay English. A label is written as text, never as HTML.

| Label | Default | Where |
|---|---|---|
| `clear` | `Clear` | The clear button's text, the year in brackets after it |
| `clearSelection` | `Clear selection` | The clear button's `aria-label` |
| `previous` | `Previous decade` | The previous arrow's `aria-label` |
| `next` | `Next decade` | The next arrow's `aria-label` |
| `year` | `Year {year}` | Each year's `aria-label`, `{year}` replaced |

```javascript
initYearPicker('my-year-field', {
    labels: { clear: 'Išvalyti', year: '{year} metai' }
});
```

### Keyboard

| Key | Where | What it does |
|---|---|---|
| Down arrow | the field | Opens the dropdown, the focus on the field's year, else on this year |
| Arrows | a year | Move by a year or by a row, on to the next page and back |
| Enter | a year | Picks it; the focus goes back to the field |
| Escape | anywhere | Closes the dropdown; from inside it, the focus goes back to the field |

Tab stops once in the grid of years.

A field keeps the name it has, by a `<label>`, an `aria-label` or an `aria-labelledby`; a
field with none gets the `aria-label` *Year picker input*.

## JavaScript API

### Initialization Functions

#### `initYearPicker(fieldClass, options)`
Initialize year picker for elements with a specific class:

```javascript
// Initialize for elements with class 'my-year-field'
initYearPicker('my-year-field', {
    minYear: 1980,
    maxYear: 2030,
    defaultYear: 2023
});
```

#### `addYearPicker(selector, options)`
Add year picker to elements matching a CSS selector:

```javascript
// Add to all inputs with class 'year-input'
addYearPicker('.year-input', {
    minYear: 2000,
    maxYear: 2050
});
```

### Modal Support Functions

#### `initYearPickerForModal(fieldId, options)`
Initialize one field, its dropdown at a z-index of your own while that field is open:

```javascript
initYearPickerForModal('modal-year-field', {
    minYear: 1990,
    maxYear: 2030,
    zIndex: 10000
});
```

#### `setYearPickerZIndex(zIndex)`
Set the dropdown's z-index for every field without one of its own.
`resetYearPickerPositioning()` drops them all:

```javascript
setYearPickerZIndex(99999);
```

### Value Management Functions

#### `setYearPickerValue(fieldId, year)`
```javascript
setYearPickerValue('my-field', 2023);
```

#### `getYearPickerValue(fieldId)`
```javascript
const year = getYearPickerValue('my-field');
```

#### `clearYearPicker(fieldId)`
```javascript
clearYearPicker('my-field');
```

#### `hasYearPickerValue(fieldId)`
```javascript
const hasValue = hasYearPickerValue('my-field');
```

### Configuration Functions

#### `updateYearPicker(fieldId, options)`
Update field configuration:

```javascript
updateYearPicker('my-field', {
    minYear: 2020,
    maxYear: 2030,
    value: 2025
});
```

#### `removeYearPicker(fieldId)`
Remove year picker from a field:

```javascript
removeYearPicker('my-field');
```

## Events

The year picker dispatches custom events for integration:

### yearSelected Event
Triggered when a year is selected:

```javascript
document.getElementById('my-field').addEventListener('yearSelected', function(e) {
    console.log('Selected year:', e.detail.year);
    console.log('Input element:', e.detail.input);
    console.log('Programmatic:', e.detail.programmatic); // true if set via API
});
```

### yearCleared Event
Triggered when the field is cleared:

```javascript
document.getElementById('my-field').addEventListener('yearCleared', function(e) {
    console.log('Cleared year:', e.detail.oldValue);
    console.log('Input element:', e.detail.input);
});
```

### change Event
Standard change event is also triggered for form compatibility:

```javascript
document.getElementById('my-field').addEventListener('change', function(e) {
    console.log('Field changed:', e.target.value);
});
```

## Styling

### Theme

Every colour, border, radius and shadow of the dropdown is a CSS custom property. Set
any of them on `:root`, on the `container` or on another ancestor of the dropdown:

```css
.my-dialog {
    --year-picker-radius: 0;
    --year-picker-shadow: none;
    --year-picker-year-selected-background: #1c1b19;
}
```

| Property | Default |
|---|---|
| `--year-picker-background` | `white` |
| `--year-picker-border` | `1px solid #ddd` |
| `--year-picker-border-top` | the value of `--year-picker-border` |
| `--year-picker-radius` | `4px` |
| `--year-picker-shadow` | `0 4px 20px rgba(0, 0, 0, 0.15)` |
| `--year-picker-shadow-above` | `0 -4px 20px rgba(0, 0, 0, 0.15)` |
| `--year-picker-shadow-modal` | `0 8px 32px rgba(0, 0, 0, 0.25)` |
| `--year-picker-arrow-color` | `white` |
| `--year-picker-arrow-shadow` | `drop-shadow(0 -2px 2px rgba(0, 0, 0, 0.1))` |
| `--year-picker-arrow-shadow-above` | `drop-shadow(0 2px 2px rgba(0, 0, 0, 0.1))` |
| `--year-picker-nav-background` | `#f8f9fa` |
| `--year-picker-nav-border` | `1px solid #ddd` |
| `--year-picker-nav-radius` | `4px` |
| `--year-picker-nav-color` | `#495057` |
| `--year-picker-nav-hover-background` | `#e9ecef` |
| `--year-picker-nav-hover-border-color` | `#adb5bd` |
| `--year-picker-nav-hover-color` | `#212529` |
| `--year-picker-nav-active-background` | `#dee2e6` |
| `--year-picker-nav-disabled-background` | `#f8f9fa` |
| `--year-picker-range-color` | `#212529` |
| `--year-picker-year-background` | `#f8f9fa` |
| `--year-picker-year-border` | `1px solid transparent` |
| `--year-picker-year-radius` | `4px` |
| `--year-picker-year-color` | `#495057` |
| `--year-picker-year-hover-background` | `#e9ecef` |
| `--year-picker-year-hover-border-color` | `#dee2e6` |
| `--year-picker-year-hover-color` | `#212529` |
| `--year-picker-year-hover-shadow` | `0 2px 4px rgba(0, 0, 0, 0.1)` |
| `--year-picker-year-selected-background` | `#007bff` |
| `--year-picker-year-selected-border-color` | `#0056b3` |
| `--year-picker-year-selected-color` | `white` |
| `--year-picker-year-selected-shadow` | `0 2px 8px rgba(0, 123, 255, 0.3)` |
| `--year-picker-year-selected-hover-background` | `#0056b3` |
| `--year-picker-year-selected-hover-border-color` | `#dee2e6` |
| `--year-picker-year-selected-hover-color` | `#212529` |
| `--year-picker-year-selected-hover-shadow` | `0 2px 4px rgba(0, 0, 0, 0.1)` |
| `--year-picker-year-disabled-background` | `transparent` |
| `--year-picker-year-disabled-color` | `#adb5bd` |
| `--year-picker-footer-border` | `1px solid #e9ecef` |
| `--year-picker-clear-background` | `#dc3545` |
| `--year-picker-clear-border` | `1px solid #dc3545` |
| `--year-picker-clear-radius` | `4px` |
| `--year-picker-clear-color` | `white` |
| `--year-picker-clear-hover-background` | `#c82333` |
| `--year-picker-clear-hover-border-color` | `#bd2130` |
| `--year-picker-clear-active-shadow` | `inset 0 2px 4px rgba(0, 0, 0, 0.1)` |

`-above` is the dropdown opened over its field, `-modal` the one of a field in a modal the
picker recognises (the class `modal` or `modal-dialog`, or a fixed overlay); both arrow
shadows are `filter` values.

### CSS Classes

The component uses these CSS classes for styling:

- `.year-picker-input`: Applied to input fields
- `.year-picker-dropdown`: Main dropdown container
- `.year-picker-has-value`: Added when field has a value
- `.year-item.selected`: The field's year; none when the field is empty
- `.year-item[aria-current]`: This year, which has no look of its own
- `.year-item.selectable`: Selectable years
- `.year-item.disabled`: Disabled years (outside min/max range)

### Custom Styling Example

```css
/* Custom input styling */
.year-picker-input {
    border: 2px solid #e9ecef;
    border-radius: 8px;
    padding: 12px;
    font-size: 16px;
}

.year-picker-input:focus {
    border-color: #007bff;
    box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.25);
}

/* Custom dropdown styling */
.year-picker-dropdown {
    border-radius: 12px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
}

/* Custom year item styling */
.year-item.selected {
    background: #28a745;
    border-color: #1e7e34;
}
```

## Django Template Examples

### Basic Form

```html
<!-- template.html -->
{% load static %}
<!DOCTYPE html>
<html>
<head>
    <link rel="stylesheet" href="{% static 'css/year_picker.css' %}">
</head>
<body>
    <form method="post">
        {% csrf_token %}
        {{ form.as_p }}
        <button type="submit">Submit</button>
    </form>
    
    <script src="{% static 'js/year_picker.js' %}"></script>
</body>
</html>
```

### Bootstrap Modal Integration

```html
<!-- Modal with year picker -->
<div class="modal fade" id="myModal">
    <div class="modal-dialog">
        <div class="modal-content">
            <div class="modal-body">
                <input type="text" id="modal-year" class="form-control year-picker-input" 
                       data-min-year="2000" data-max-year="2030">
            </div>
        </div>
    </div>
</div>

<script>
// Initialize for modal with higher z-index
$('#myModal').on('shown.bs.modal', function() {
    initYearPickerForModal('modal-year', {
        zIndex: 10000
    });
});
</script>
```

## Browser Support

- Chrome 66+
- Firefox 61+
- Safari 12+
- Edge 79+

A modal `<dialog>` as the `container` needs Firefox 98+ or Safari 15.4+.

## Dependencies

- No external JavaScript dependencies
- Pure vanilla JavaScript implementation
- CSS uses modern features (Grid, Flexbox)

## License

This project is open source. Feel free to use and modify according to your needs.

## Contributing

When contributing:

1. Maintain backward compatibility
2. Test with different modal libraries (Bootstrap, Material-UI, etc.)
3. Ensure responsive design works on all screen sizes
4. Follow existing code style and patterns
5. Update this README for any new features

## Changelog

### v1.0.0
- Initial release
- Basic year picker functionality
- Modal support with automatic z-index detection
- Responsive design
- Django form integration
- Custom event system
- Comprehensive JavaScript API