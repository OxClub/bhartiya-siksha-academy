# Bhartiya Siksha Academy (Netlify)

## Deploy
1. Is folder ki files GitHub repo mein push karein.
2. Netlify > Add new project > Import an existing project > GitHub > repo chunein. Settings netlify.toml se aa jayengi. Deploy.
3. Netlify > Project configuration > Environment variables > `SETUP_KEY` (8+ akshar) add karein, phir Deploys > Trigger deploy.
4. `https://aapki-site.netlify.app/#/setup` kholkar admin banayein, phir Admin > Settings mein UPI ID dalein.

SETUP_KEY ko GitHub par kabhi na likhein.

## Seemayein
- Payment manual hai: student UTR dalta hai, admin bank mein milakar approve karta hai.
- OTP / email verification / forgot password email nahi hai (admin password reset karta hai).
- File upload max 200 MB. Badi videos ke liye YouTube link use karein.
- Netlify free plan mein mahine ke credits seemit hain; video/PDF traffic se jaldi khatam ho sakte hain.
- Data Netlify Blobs mein hai. Bade student number ke liye proper database lagana hoga.
- Paise lene se pehle Privacy Policy, Terms aur Refund Policy jodein.
