# Connecting abgen.ru to Runable

## Current Status
- **Live URL:** https://i3tfkfsdoksvqub4mabdr53suo7g5hqc.runable.site
- **Target Domain:** abgen.ru
- **Status:** Ready for DNS setup

## DNS Configuration

Add this record to your registrar where abgen.ru is registered:

### Option 1: CNAME (Preferred)
```
Type:  CNAME
Name:  @ (or leave empty for root)
Value: i3tfkfsdoksvqub4mabdr53suo7g5hqc.runable.site
TTL:   3600 (or default)
```

### Option 2: A Record (if CNAME not allowed at root)
Check Runable Settings → Domains for the IP address, then add:
```
Type:  A
Name:  @
Value: [IP from Runable panel]
TTL:   3600
```

## Verification
After DNS propagates (5-48 hours), test:
```bash
nslookup abgen.ru
curl https://abgen.ru
```

## Environment Updates
Once live, update `/home/user/avito-bot/.env.local`:
```
PUBLIC_URL=https://abgen.ru
```

## CryptoCloud Webhook
Update webhook URL in CryptoCloud dashboard:
```
https://abgen.ru/api/subscription/webhook
```

## Runable Settings
- Project: Avito AI Bot
- Panel Location: Settings → Domains
- Contact Support if issues occur
