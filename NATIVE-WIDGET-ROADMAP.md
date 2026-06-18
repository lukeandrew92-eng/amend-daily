# Native Android Widget Roadmap

Stage 1 contains a visual widget preview only. A browser-installed PWA does not publish a true Android App Widget.

## Recommended direction

Package the participant experience in a native Android application shell and build the widget with Android's App Widget system. Jetpack Glance is the preferred modern Kotlin approach for a new Compose-oriented implementation, while still operating within AppWidget and RemoteViews limitations.

The web application can remain the main product interface, but the widget needs native code, native storage access and Android lifecycle handling.

## Proposed Android structure

```text
Android app
  - Native launcher activity
  - Trusted web or native screen container
  - Authentication bridge
  - Local encrypted data layer
  - Daily-content repository
  - App Widget provider using Jetpack Glance
  - WorkManager refresh jobs
  - Deep-link routing
```

## Widget sizes

Build responsive layouts for:

- Small: logo and one-line anchor
- Medium: logo, short daily statement and tap action
- Wide: full daily statement where space permits

Use responsive size classes rather than assuming fixed pixel dimensions. Android launchers can resize widgets differently.

## Data flow

1. The participant app receives or selects the approved daily statement.
2. The statement is cached in a local native repository.
3. The widget reads only the minimum display-safe fields.
4. A daily WorkManager job and app-open event request a widget refresh.
5. The widget keeps the last approved cached statement when offline.
6. Tapping the widget opens the Today screen through a deep link.

Recommended cached widget record:

```text
messageId
shortText
fullText
contentVersion
localDate
expiresAt
privacyMode
```

Do not store journal text, assessment answers or explicit wound labels in the widget record.

## Refresh strategy

- Refresh when the participant opens the app.
- Refresh after successful daily content sync.
- Schedule one daily WorkManager job with reasonable flexibility.
- Avoid frequent polling and unnecessary battery use.
- Keep the previous message if a refresh fails.
- Prevent repeated refresh loops after timezone or clock changes.

## Widget configuration

Provide an optional configuration screen where the participant chooses:

- Full statement
- Short statement
- Logo and one-line anchor
- Whether the text is hidden until tap
- Preferred background treatment

The default should prioritise privacy on visible home screens.

## User interaction

Recommended tap actions:

- Tap statement: open Today
- Tap Amend logo: open app home
- Optional action: mark “This landed” only after opening the app, not directly on the widget, unless privacy and accidental-tap behaviour have been carefully reviewed

## Pinning from inside the app

On supported Android launchers, the native app can request that the user pin a widget after completing setup. It must still be a clear user action and the launcher may control the final placement.

## Privacy

- Never display journal notes.
- Avoid explicit core-wound or mental-health labels on a visible widget.
- Offer a discreet mode.
- Clear widget data at logout and account deletion.
- Keep notification and widget content separate from diagnostic claims.
- Consider whether the device is shared.

## Offline behaviour

The widget should:

- Show the last valid daily statement.
- Indicate only when content is unavailable, without exposing technical details.
- Open the local Today screen even while offline.
- Queue feedback until the participant is back in the full app.

## Lock-screen support

Do not promise a universal Android lock-screen widget.

Home-screen App Widgets are standard Android functionality. Lock-screen surfaces vary by Android version, phone manufacturer, launcher and device policy. Samsung and Google Pixel devices must be tested separately, and the product copy should describe only the behaviour confirmed on each supported device.

## Packaging choices

### Option A - Native Android application

Best long-term control.

- Kotlin
- Jetpack Compose
- Jetpack Glance widget
- WorkManager
- DataStore or Room
- Secure network layer

### Option B - Web-to-native shell

Faster reuse of the PWA, but still requires custom native code for the widget and secure data bridge.

- Native wrapper around the web application
- JavaScript/native bridge for daily content
- Glance widget module
- Native notification and deep-link integration

Do not assume a generic wrapper automatically creates widgets.

## Testing matrix

At minimum test:

- Current Samsung Galaxy device and One UI launcher
- Current Google Pixel device and Pixel Launcher
- Small and large screen widths
- Android light and dark system modes
- Font scaling
- Widget resizing
- Device restart
- App force-stop
- Offline startup
- Timezone change
- Daylight-saving transition
- Account logout and deletion
- App update
- Launcher replacement where support is claimed

## Release acceptance criteria

- Widget always opens the correct participant account and Today screen.
- No private journal or assessment text is displayed.
- Daily content remains stable for the local calendar day.
- Offline fallback works.
- Logout clears visible personalised content.
- Resize layouts do not clip the Amend wordmark or statement.
- Samsung and Pixel behaviour is documented separately.
