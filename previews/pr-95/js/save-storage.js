(function (root, factory) {
  const saveStorage = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = saveStorage;
  if (root) root.AifusSaveStorage = saveStorage;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const SAVE_SCHEMA_VERSION = 1;

  function isPlainObject(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  function validateSave(value, validClassIds) {
    if (!isPlainObject(value) || !validClassIds.has(value.classId)) return false;
    const stringFields = ['name', 'tunicColor', 'capeColor'];
    const numberFields = ['level', 'xp', 'xpToNext', 'hp', 'kamas', 'statPoints', 'spellPoints', 'wx', 'wy'];
    const objectFields = ['stats', 'equipment', 'spellLevels', 'quests', 'zaaps'];
    const arrayFields = ['spellBar', 'itemBar', 'inventory'];

    return stringFields.every(key => value[key] === undefined || typeof value[key] === 'string') &&
      numberFields.every(key => value[key] === undefined || (typeof value[key] === 'number' && Number.isFinite(value[key]))) &&
      objectFields.every(key => value[key] === undefined || isPlainObject(value[key])) &&
      arrayFields.every(key => value[key] === undefined || Array.isArray(value[key]));
  }

  function createSaveStorage({ getStorage, classIds, onIssue = () => {} }) {
    if (typeof getStorage !== 'function') throw new TypeError('getStorage must be a function.');
    if (!Array.isArray(classIds) || classIds.length === 0) throw new TypeError('classIds must be a non-empty array.');

    const validClassIds = new Set(classIds);
    const key = 'incarnam_rpg_save_v6';
    const backupKey = `${key}.backup`;
    const recoveryKey = `${key}.recovery`;
    let memorySave = null;

    function report(type, error) {
      onIssue({ type, error });
    }

    function parseAndMigrate(raw) {
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (error) {
        return { error };
      }

      if (!validateSave(parsed, validClassIds)) {
        return { error: new Error('Save data has an invalid structure or class identifier.') };
      }
      if (parsed.schemaVersion !== undefined &&
          (!Number.isInteger(parsed.schemaVersion) ||
           parsed.schemaVersion < 1 ||
           parsed.schemaVersion > SAVE_SCHEMA_VERSION)) {
        return { error: new Error(`Unsupported save schema version: ${parsed.schemaVersion}.`) };
      }

      return {
        value: parsed.schemaVersion === SAVE_SCHEMA_VERSION
          ? parsed
          : { ...parsed, schemaVersion: SAVE_SCHEMA_VERSION }
      };
    }

    function getStore() {
      try {
        return getStorage();
      } catch (error) {
        report('storage-unavailable', error);
        return null;
      }
    }

    function read(storage, storageKey, type) {
      try {
        return { raw: storage.getItem(storageKey) };
      } catch (error) {
        report(type, error);
        return { error };
      }
    }

    function preserveRecovery(storage, raw) {
      const existing = read(storage, recoveryKey, 'recovery-read-failed');
      if (existing.error) return false;
      if (existing.raw !== null) {
        if (existing.raw === raw) return true;
        const parsedExisting = parseAndMigrate(existing.raw);
        if (parsedExisting.value) {
          report('recovery-slot-occupied', new Error('A different valid recovery save already occupies the recovery slot.'));
          return false;
        }
        report('recovery-invalid', parsedExisting.error);
        return false;
      }
      try {
        storage.setItem(recoveryKey, raw);
        return true;
      } catch (error) {
        report('recovery-write-failed', error);
        return false;
      }
    }

    function load() {
      const storage = getStore();
      if (!storage) return memorySave;

      const primary = read(storage, key, 'primary-read-failed');
      if (primary.error) return memorySave;

      let primaryError = null;
      if (primary.raw !== null) {
        const parsedPrimary = parseAndMigrate(primary.raw);
        if (parsedPrimary.value) {
          memorySave = parsedPrimary.value;
          return memorySave;
        }
        primaryError = parsedPrimary.error;
        report('primary-invalid', parsedPrimary.error);
      }

      const backup = read(storage, backupKey, 'backup-read-failed');
      if (backup.error) return memorySave;
      if (backup.raw === null) {
        if (primaryError) report('recovery-unavailable', primaryError);
        return memorySave;
      }
      const parsedBackup = parseAndMigrate(backup.raw);
      if (!parsedBackup.value) {
        report('backup-invalid', parsedBackup.error);
        return memorySave;
      }

      memorySave = parsedBackup.value;
      report('backup-recovered', null);

      if (primary.raw !== null && !preserveRecovery(storage, primary.raw)) return memorySave;
      try {
        storage.setItem(key, backup.raw);
      } catch (error) {
        report('primary-restore-failed', error);
      }
      return memorySave;
    }

    function save(data) {
      if (!validateSave(data, validClassIds)) {
        const error = new Error('Refusing to save invalid player data.');
        report('save-invalid', error);
        return false;
      }

      const nextSave = { ...data, schemaVersion: SAVE_SCHEMA_VERSION };
      const serialized = JSON.stringify(nextSave);
      const storage = getStore();
      memorySave = nextSave;
      if (!storage) return false;

      const primary = read(storage, key, 'primary-read-failed');
      if (primary.error) return false;

      if (primary.raw !== null) {
        const parsedPrimary = parseAndMigrate(primary.raw);
        if (parsedPrimary.value) {
          try {
            storage.setItem(backupKey, primary.raw);
          } catch (error) {
            report('backup-write-failed', error);
            return false;
          }
        } else if (!preserveRecovery(storage, primary.raw)) {
          return false;
        }
      }

      try {
        storage.setItem(key, serialized);
        return true;
      } catch (error) {
        report('primary-write-failed', error);
        return false;
      }
    }

    return { load, save };
  }

  return { createSaveStorage, SAVE_SCHEMA_VERSION };
});
