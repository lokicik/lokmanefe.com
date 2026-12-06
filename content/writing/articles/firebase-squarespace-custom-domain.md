---
title: "Fix Firebase Email Domain Verification Failing on Squarespace DNS (Duplicate Host & Trailing Dot)"
date: "2025-10-05"
lastModified: "2026-12-04"
excerpt: "Firebase email domain verification fails on Squarespace DNS because Squarespace automatically appends your root domain to Host fields and mishandles trailing dots on CNAME targets. Use @ for root TXT records, enter only firebase1._domainkey and firebase2._domainkey, and remove the final dot."
published: true
tags: ["firebase", "squarespace", "dns", "email", "debugging"]
---

**Firebase custom email domain verification fails on Squarespace DNS for two reasons: Squarespace automatically appends your root domain to every Host field (turning `firebase1._domainkey.mydomain.com` into `firebase1._domainkey.mydomain.com.mydomain.com`), and it does not want the trailing dot Firebase shows on DKIM CNAME targets.** Enter `@` for root TXT records, enter only `firebase1._domainkey` and `firebase2._domainkey` without your domain name, and remove the final `.` from each CNAME target. Firebase verified my domain in seconds after sitting stuck for 48 hours.

## Quick fix: Firebase records vs. what to enter in Squarespace

| Firebase asks for (Host) | Enter in Squarespace (Host) | Type | Value (remove trailing dot) |
| --- | --- | --- | --- |
| `mydomain.com` | `@` | TXT | `v=spf1 include:_spf.firebasemail.com ~all` |
| `mydomain.com` | `@` | TXT | `firebase=my-backend` |
| `firebase1._domainkey.mydomain.com` | `firebase1._domainkey` | CNAME | `mail-mydomain-com.dkim1._domainkey.firebasemail.com` |
| `firebase2._domainkey.mydomain.com` | `firebase2._domainkey` | CNAME | `mail-mydomain-com.dkim2._domainkey.firebasemail.com` |

---

## The setup that got stuck for 48 hours

I tried connecting my Squarespace domain to Firebase so my emails would look a little less suspicious.
Two days later Firebase still said **"Verification failed."**

No errors. No guidance.

Firebase originally gave me these four DNS records:

| Domain | Type | Value |
| --- | --- | --- |
| `mydomain.com` | TXT | `v=spf1 include:_spf.firebasemail.com ~all` |
| `mydomain.com` | TXT | `firebase=my-backend` |
| `firebase1._domainkey.mydomain.com` | CNAME | `mail-mydomain-com.dkim1._domainkey.firebasemail.com.` |
| `firebase2._domainkey.mydomain.com` | CNAME | `mail-mydomain-com.dkim2._domainkey.firebasemail.com.` |

I added them verbatim in Squarespace and waited two days. Nothing happened.

---

## Where it goes wrong

Squarespace tries to be helpful and automatically appends your root domain to every Host entry.

So when you type:

```bash
firebase1._domainkey.mydomain.com
```

Squarespace saves it as:

```bash
firebase1._domainkey.mydomain.com.mydomain.com
```

It looks fine inside the panel, but Firebase checks DNS for exact record matches: it looks for `firebase1._domainkey.mydomain.com`, finds nothing there, and refuses to verify.

### Remove the trailing dot on CNAME values

Firebase's setup page shows CNAME targets that end with a dot, like this:

```bash
mail-mydomain-com.dkim1._domainkey.firebasemail.com.
```

That trailing dot means "this is a fully qualified domain name." Some DNS providers expect it, but Squarespace does not. If you leave the dot in, Squarespace may reject the record or mishandle it, causing Firebase verification to fail again. Remove the final dot when entering the record in Squarespace:

```bash
mail-mydomain-com.dkim1._domainkey.firebasemail.com
```

Once I stripped the redundant root domain from the Host fields and removed the trailing dot from the CNAME targets, I saved the records, hit Verify again, and it succeeded in seconds.

---

## Sanity check with `dig`

To confirm your records are live before clicking Verify in Firebase, run:

```bash
dig CNAME firebase1._domainkey.mydomain.com
dig TXT mydomain.com
```

If you see Firebase's exact values (and no doubled domain name), you are good. If not, wait a few minutes for DNS propagation and recheck.

### Fallback: use a subdomain

If your root domain already has conflicting DNS records, use a subdomain like `mail.mydomain.com` instead. Firebase accepts a subdomain as long as its TXT and CNAME records resolve cleanly.
