# 📚 MindGuard AI - Documentation

This folder contains production-essential technical documentation for MindGuard AI.

---

## 📋 Document Index

### 🚀 Deployment & Infrastructure
**[deployment-infrastructure-blueprint.md](./deployment-infrastructure-blueprint.md)**
- Production deployment architecture
- Infrastructure setup (Vercel, Railway, MongoDB Atlas, Redis)
- Environment configuration
- Scaling strategies
- Cost breakdown

### 🔐 Security & Compliance
**[security-scale-blueprint.md](./security-scale-blueprint.md)**
- 15-layer security architecture
- Security best practices
- Threat mitigation strategies
- Compliance requirements (DPDP Act 2023)
- Security monitoring

**[CREDENTIAL_ROTATION.md](./CREDENTIAL_ROTATION.md)**
- Credential rotation procedures
- Secret management
- Key rotation schedules
- Emergency procedures

### 🔑 Authentication
**[OAUTH-IMPLEMENTATION-GUIDE.md](./OAUTH-IMPLEMENTATION-GUIDE.md)**
- OAuth 2.0 implementation
- Social login (Google)
- Token management
- Security considerations

### ⚙️ Scaling & Performance
**[WORKER-SCALING-GUIDE.md](./WORKER-SCALING-GUIDE.md)**
- Background job processing
- Queue management
- Worker scaling strategies
- Performance optimization

---

## 🎯 Primary Documentation

For complete technical specifications, refer to:

**[../REBUILD-BLUEPRINT.md](../REBUILD-BLUEPRINT.md)** - **SINGLE SOURCE OF TRUTH**
- Complete system architecture
- All features and requirements
- Database schemas
- API specifications
- Implementation phases
- Security architecture
- Compliance requirements

**[../REBUILD-STATUS.md](../REBUILD-STATUS.md)** - Current implementation progress

**[../README.md](../README.md)** - Project overview

---

## 📖 How to Use This Documentation

### For Developers:
1. Start with **REBUILD-BLUEPRINT.md** (root folder) for complete specifications
2. Refer to specific docs in this folder for implementation details
3. Follow security guidelines from **security-scale-blueprint.md**
4. Use deployment guide when setting up infrastructure

### For DevOps:
1. **deployment-infrastructure-blueprint.md** - Infrastructure setup
2. **CREDENTIAL_ROTATION.md** - Security operations
3. **WORKER-SCALING-GUIDE.md** - Scaling strategies

### For Security Team:
1. **security-scale-blueprint.md** - Security architecture
2. **CREDENTIAL_ROTATION.md** - Credential management
3. **OAUTH-IMPLEMENTATION-GUIDE.md** - Auth security

---

## 🔄 Document Maintenance

### Update Frequency:
- **Deployment docs:** Update when infrastructure changes
- **Security docs:** Review quarterly, update as needed
- **Scaling docs:** Update when scaling thresholds change
- **Auth docs:** Update when auth flow changes

### Version Control:
- All documentation is version-controlled in Git
- Major changes require PR review
- Keep changelog in commit messages

---

## 📞 Questions?

If you have questions about any documentation:
1. Check **REBUILD-BLUEPRINT.md** first (most comprehensive)
2. Search existing docs in this folder
3. Contact the development team

---

**Last Updated:** April 18, 2026  
**Maintained By:** MindGuard AI Development Team
