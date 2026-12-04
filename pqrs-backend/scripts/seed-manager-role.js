// scripts/seed-manager-role.js
// Crea el rol "manager" con permisos básicos y un usuario "carlos" asignado a él.
// Idempotente: se puede ejecutar cuantas veces se quiera.
require('dotenv').config();
const {
  sequelize, Role, User, UserRole, UserStatus, Profile, DocumentType,
  Module, Permission, RoleModulePermission,
} = require('../src/models');
const { hashPassword } = require('../src/utils/password');

async function run() {
  try {
    // 1. Rol manager (ya existe en el seed base; findOrCreate lo respeta)
    const [managerRole] = await Role.findOrCreate({
      where: { name: 'manager' },
      defaults: { description: 'Gestor de PQRS', is_active: 1 },
    });
    console.log(`✅ Rol manager (id=${managerRole.id})`);

    // 2. Permisos del manager: Dashboard+view, PQRS+view, PQRS+edit
    const pairs = [
      ['Dashboard', 'view'],
      ['PQRS', 'view'],
      ['PQRS', 'edit'],
    ];
    for (const [moduleName, permissionName] of pairs) {
      const mod = await Module.findOne({ where: { name: moduleName } });
      const perm = await Permission.findOne({ where: { name: permissionName } });
      if (!mod || !perm) {
        console.log(`   ⚠ No existe ${moduleName}/${permissionName}`);
        continue;
      }
      const [, created] = await RoleModulePermission.findOrCreate({
        where: {
          role_id: managerRole.id,
          module_id: mod.id,
          permission_id: perm.id,
        },
        defaults: {},
      });
      console.log(`   ${created ? '+' : '='} ${moduleName} / ${permissionName}`);
    }

    // 3. Usuario carlos (si no existe)
    const activeStatus = await UserStatus.findOne({ where: { name: 'active' } });
    const [carlos] = await User.findOrCreate({
      where: { username: 'carlos' },
      defaults: {
        email: 'carlos@pqrs.com',
        password_hash: await hashPassword('carlos123'),
        status_id: activeStatus?.id ?? 1,
      },
    });
    console.log(`✅ Usuario carlos (id=${carlos.id})`);

    // 4. Perfil de carlos
    const docCC = await DocumentType.findOne({ where: { name: 'CC' } });
    const [profile, profileCreated] = await Profile.findOrCreate({
      where: { user_id: carlos.id },
      defaults: {
        first_name: 'Carlos',
        last_name: 'Gestor',
        document_type_id: docCC.id,
        document_number: '11111111',
        phone: '3001112233',
        address: 'Oficina de gestión',
      },
    });
    console.log(`   ${profileCreated ? '+' : '='} Perfil id=${profile.id}`);

    // 5. Rol manager activo para carlos
    const [userRole, created] = await UserRole.findOrCreate({
      where: { user_id: carlos.id, role_id: managerRole.id },
      defaults: { status_id: activeStatus?.id ?? 1 },
    });
    if (!created && userRole.status_id !== (activeStatus?.id ?? 1)) {
      await userRole.update({ status_id: activeStatus?.id ?? 1 });
    }
    console.log(`✅ Rol manager asignado a carlos (user_role_id=${userRole.id})`);

    console.log('\n🎉 Manager listo. Credenciales: carlos / carlos123');
  } catch (err) {
    console.error('❌', err.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

run();
