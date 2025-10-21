# Dark Mode Setup Guide for Tailwind CSS v4

## Overview

Your project uses **Tailwind CSS v4** which uses **CSS-based configuration** directly in your stylesheets. No JavaScript config files needed!

## Current Setup Analysis

### What You Already Have (Working!)

Your dark mode is already configured correctly! Here's how it works:

#### 1. CSS Configuration ([globals.css](app/globals.css))

```css
@custom-variant dark (&:is(.dark *));
```

**What it does:**
- Tells Tailwind to use **class-based** dark mode
- Dark mode activates when the `.dark` class is present on any parent element
- Any element inside an element with `.dark` class will use dark mode styles

#### 2. Theme Provider ([lib/theme-context.tsx](lib/theme-context.tsx))

Your `ThemeProvider` component:
```tsx
useEffect(() => {
  localStorage.setItem("theme", theme);
  if (theme === "dark") {
    document.documentElement.classList.add("dark");  // Adds class to <html>
  } else {
    document.documentElement.classList.remove("dark");
  }
}, [theme]);
```

**What it does:**
- Adds/removes the `dark` class to the `<html>` element
- Saves user preference to localStorage
- Detects system preference on first load

#### 3. CSS Variables ([globals.css](app/globals.css))

```css
:root {
  /* Light mode colors */
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  /* ... more variables */
}

.dark {
  /* Dark mode colors */
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  /* ... more variables */
}
```

**What it does:**
- Defines CSS variables for light mode in `:root`
- Overrides them for dark mode in `.dark` selector
- Uses modern OKLCH color format for better color accuracy

## How to Use Dark Mode in Your Components

### Basic Example

```tsx
<div className="bg-white dark:bg-gray-900">
  <h1 className="text-gray-900 dark:text-white">
    Hello World
  </h1>
</div>
```

### Your Layout Example ([app/layout.tsx](app/layout.tsx))

```tsx
<body className="bg-gray-50 dark:bg-gray-950 text-foreground">
  {/* Content */}
</body>
```

## Advanced Configuration Options

### Custom Dark Mode Variants

You can create custom dark mode variants in `globals.css`:

```css
/* Multiple dark mode variants */
@custom-variant dark (&:is(.dark *));
@custom-variant dark-hover (&:is(.dark *):hover);
@custom-variant dark-focus (&:is(.dark *):focus);
```

### Alternative Dark Mode Strategies

#### 1. Class-based (What You Use - Recommended)
```css
@custom-variant dark (&:is(.dark *));
```
- User controls theme with toggle
- Persists in localStorage
- Best for apps with theme switcher

#### 2. Media Query Based
```css
@custom-variant dark (@media (prefers-color-scheme: dark));
```
- Automatically follows system preference
- No toggle needed
- Best for simple sites

#### 3. Hybrid Approach
```css
@custom-variant dark (&:is(.dark *)), (@media (prefers-color-scheme: dark) and (not .light *));
```
- Respects both class and system preference
- Falls back to system if no class set
- Best for maximum flexibility

## Common Dark Mode Patterns

### 1. Background & Text
```tsx
className="bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
```

### 2. Borders
```tsx
className="border border-gray-200 dark:border-gray-800"
```

### 3. Hover States
```tsx
className="hover:bg-gray-100 dark:hover:bg-gray-800"
```

### 4. Using CSS Variables (Your Approach)
```tsx
className="bg-background text-foreground"
// Automatically uses light/dark values based on .dark class
```

## Toggle Implementation

### Your Current Toggle (Example from Navbar)

```tsx
import { useTheme } from "@/lib/theme-context";

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button onClick={toggleTheme}>
      {theme === "dark" ? "☀️" : "🌙"}
    </button>
  );
}
```

### Enhanced Toggle with Icons

```tsx
import { Moon, Sun } from "lucide-react";

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700"
    >
      {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}
```

## Troubleshooting

### Dark Mode Not Working?

1. **Check if `.dark` class is applied**
   - Open DevTools → Inspect `<html>` element
   - Should see `<html class="dark">` when dark mode active

2. **Verify CSS configuration**
   - Check line 4 in `globals.css`
   - Should have: `@custom-variant dark (&:is(.dark *));`

3. **Check ThemeProvider is wrapping app**
   - In `layout.tsx`, ensure `<ThemeProvider>` wraps content
   - Should be after `<html>` and `<body>` tags

4. **localStorage issues**
   - Clear localStorage: `localStorage.removeItem("theme")`
   - Reload page

### Styles Not Applying

```tsx
// ❌ Wrong - CSS variable without dark variant
<div className="bg-[var(--background)]">

// ✅ Correct - Use semantic class names
<div className="bg-background">

// ✅ Also correct - Explicit dark variant
<div className="bg-white dark:bg-gray-900">
```

## Tailwind v4 Configuration Reference

Tailwind v4 uses **CSS-first configuration**:

- **Dark mode:** `@custom-variant dark (&:is(.dark *));` in your CSS file
- **Theme customization:** `@theme inline { }` block in your CSS file
- **No `tailwind.config.js` needed** - everything is configured in stylesheets

Example from your project:
```css
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  /* ... more theme tokens */
}
```

## Best Practices

### 1. Use CSS Variables for Consistent Theming
```tsx
// ✅ Good - Uses design system
<div className="bg-background text-foreground">

// ⚠️ Okay - But harder to maintain
<div className="bg-white dark:bg-gray-900 text-gray-900 dark:text-white">
```

### 2. Define Dark Variants for All Colors
```css
:root {
  --primary: oklch(0.205 0 0);
}

.dark {
  --primary: oklch(0.922 0 0);  /* Don't forget dark variant! */
}
```

### 3. Test Both Modes
- Always test your UI in both light and dark mode
- Check contrast ratios for accessibility
- Ensure all interactive elements are visible

### 4. Consider System Preference
```tsx
// Your ThemeProvider already does this!
useEffect(() => {
  const savedTheme = localStorage.getItem("theme") as Theme;
  if (savedTheme) {
    setTheme(savedTheme);
  } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
    setTheme("dark");  // Respects system preference
  }
}, []);
```

## Resources

- [Tailwind CSS v4 Documentation](https://tailwindcss.com/docs/v4-beta)
- [Dark Mode - Tailwind CSS](https://tailwindcss.com/docs/dark-mode)
- [OKLCH Color Format](https://oklch.com/)
- Your current implementation: [theme-context.tsx](lib/theme-context.tsx)

## Summary

Your dark mode setup is **already configured correctly** for Tailwind v4! You don't need a `tailwind.config.js` file because:

1. ✅ You're using `@custom-variant dark (&:is(.dark *));` in `globals.css` (v4 way)
2. ✅ You have a working `ThemeProvider` that toggles the `.dark` class
3. ✅ You're using CSS variables that change based on the `.dark` class
4. ✅ Your system respects user preference and localStorage

**No additional configuration needed!** Just keep using `dark:` variants in your className strings.
