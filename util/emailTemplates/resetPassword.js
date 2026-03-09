export const resetPasswordTemplate = ({ name, resetUrl }) => {
  return `
    <div style="font-family: Arial, sans-serif;">
      <h2>Password Reset Request</h2>
      <p>Hello ${name},</p>
      <p>You requested to reset your password for your CookMate account.</p>
      <p>Click the link below to reset your password:</p>

      <a href="${resetUrl}" 
         style="
           display:inline-block;
           padding:10px 20px;
           background:#4f46e5;
           color:#fff;
           text-decoration:none;
           border-radius:4px;
         ">
        Reset Password
      </a>

      <p>This link will expire in 15 minutes.</p>
      <p>If you did not request this, please ignore this email.</p>

      <br/>
      <p>— CookMate Team</p>
    </div>
  `;
};
