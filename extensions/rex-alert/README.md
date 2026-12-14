# Rex alerts

On macOS, install `brew install terminal-notifier` and allow notifications for terminal-notifier in System Settings. Install the repository or run `pi install ./extensions/rex-alert` from its root, then `/reload`.

During a Pi run in Rex, a blocking dialog (including ask-user or a permission request) sends one alert with the project directory name, not the prompt. Click it to activate Rex. Answer or cancel to remove the alert. The extension also marks Rex tabs as blocked for ask-user until the tool ends. This works without macOS notification permission.
