# Organizer email templates

Paste these into Supabase **Authentication → Emails**. The language follows the site that started signup or password reset.

English is used when `RedirectTo` is `https://letsdokaraoke.com/organize` or `https://www.letsdokaraoke.com/organize`. Every other return address uses Spanish. Signup also stores `locale` on the organizer account.

## Confirm signup subject

```
{{ if or (eq .RedirectTo "https://letsdokaraoke.com/organize") (eq .RedirectTo "https://www.letsdokaraoke.com/organize") }}Confirm your email — Let's Do Karaoke{{ else }}Confirma tu correo — Vamos Karaoke{{ end }}
```

## Confirm signup body

```
{{ if or (eq .RedirectTo "https://letsdokaraoke.com/organize") (eq .RedirectTo "https://www.letsdokaraoke.com/organize") }}
<h2>Let's Do Karaoke</h2>
<p>Hello,</p>
<p>Confirm your email to organize a karaoke on Let's Do Karaoke.</p>
<p><a href="{{ .ConfirmationURL }}">Confirm my email</a></p>
<p>If you did not create this account, you can ignore this message.</p>
{{ else }}
<h2>Vamos Karaoke</h2>
<p>Hola,</p>
<p>Confirma tu correo para organizar un karaoke en Vamos Karaoke.</p>
<p><a href="{{ .ConfirmationURL }}">Confirmar mi correo</a></p>
<p>Si no creaste esta cuenta, puedes ignorar este mensaje.</p>
{{ end }}
```

## Reset password subject

```
{{ if or (eq .RedirectTo "https://letsdokaraoke.com/organize") (eq .RedirectTo "https://www.letsdokaraoke.com/organize") }}Reset your password — Let's Do Karaoke{{ else }}Restablece tu contraseña — Vamos Karaoke{{ end }}
```

## Reset password body

```
{{ if or (eq .RedirectTo "https://letsdokaraoke.com/organize") (eq .RedirectTo "https://www.letsdokaraoke.com/organize") }}
<h2>Let's Do Karaoke</h2>
<p>Hello,</p>
<p>We received a request to reset your Let's Do Karaoke password.</p>
<p><a href="{{ .ConfirmationURL }}">Choose a new password</a></p>
<p>If you did not ask for this, you can ignore this message.</p>
{{ else }}
<h2>Vamos Karaoke</h2>
<p>Hola,</p>
<p>Recibimos una solicitud para restablecer tu contraseña de Vamos Karaoke.</p>
<p><a href="{{ .ConfirmationURL }}">Elegir una nueva contraseña</a></p>
<p>Si no pediste esto, puedes ignorar este mensaje.</p>
{{ end }}
```
