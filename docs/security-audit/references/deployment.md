# Deployment checklist
- Docker: inspect published ports, privileged mode, host networking, Docker socket mounts, capabilities, non-root users, image pinning, secrets, resource limits and health checks. Do not assume UFW blocks published Docker ports.
- Nginx: inspect default virtual hosts, reject unknown hosts, TLS configuration, trusted proxy headers, request limits, security headers and cache behavior. Test configuration before any approved reload. Direct IP rejection is not origin isolation.
- Ubuntu: inspect listening sockets, firewall rules, SSH settings, updates and service privileges using read-only commands. Never enable firewall or restart services automatically.
- PostgreSQL/Redis: verify network bindings, access controls, TLS where needed, backups and least privilege; never dump production records.
- Cloudflare: verify DNS proxy/tunnel, origin restrictions, TLS Full (strict) where applicable, and trusted client IP handling. Do not change DNS or WAF without approval.
- CI/CD: review token permissions, pinned third-party actions, untrusted PR execution, artifact integrity and secret handling.
