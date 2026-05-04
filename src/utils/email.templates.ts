const layout = (content: string) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Social App</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f7">
    <tr>
      <td align="center" style="padding:40px 0">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.06)">
          <!-- Header -->
          <tr>
            <td style="background-color:#6c2bd9;padding:32px 40px;text-align:center">
              <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:700;letter-spacing:2px">Social App</h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px">
              ${content}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:24px 40px;background-color:#f4f4f7;text-align:center">
              <p style="margin:0;color:#9b9b9b;font-size:12px">&copy; ${new Date().getFullYear()} Social App. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

export const emailTemplates = {
  passwordReset(tempPassword: string) {
    return {
      subject: 'Social App — Your Temporary Password',
      html: layout(`
        <h2 style="margin:0 0 16px;color:#333333;font-size:20px;font-weight:600">Password Reset</h2>
        <p style="margin:0 0 24px;color:#555555;font-size:15px;line-height:1.6">
          A password reset was requested for your account. Use the temporary password below to log in, and you'll be prompted to set a new password.
        </p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center">
              <div style="background-color:#f0ebfa;border:1px dashed #6c2bd9;border-radius:6px;padding:16px 24px;display:inline-block">
                <code style="font-size:20px;font-weight:700;color:#6c2bd9;letter-spacing:1px">${tempPassword}</code>
              </div>
            </td>
          </tr>
        </table>
        <p style="margin:24px 0 0;color:#999999;font-size:13px;line-height:1.5">
          If you did not request this reset, you can safely ignore this email. This temporary password will expire when used or when a new one is generated.
        </p>
      `),
    }
  },

  welcome(name: string, tempPassword: string) {
    return {
      subject: 'Welcome to Social App',
      html: layout(`
        <h2 style="margin:0 0 16px;color:#333333;font-size:20px;font-weight:600">Welcome to Social App, ${name}!</h2>
        <p style="margin:0 0 24px;color:#555555;font-size:15px;line-height:1.6">
          Your account has been created. Use the temporary password below to log in for the first time. You'll be prompted to set your own password.
        </p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center">
              <div style="background-color:#f0ebfa;border:1px dashed #6c2bd9;border-radius:6px;padding:16px 24px;display:inline-block">
                <code style="font-size:20px;font-weight:700;color:#6c2bd9;letter-spacing:1px">${tempPassword}</code>
              </div>
            </td>
          </tr>
        </table>
        <p style="margin:24px 0 0;color:#999999;font-size:13px;line-height:1.5">
          For security, please change your password immediately after logging in.
        </p>
      `),
    }
  },
}
