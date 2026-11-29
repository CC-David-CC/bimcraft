/* SPDX-License-Identifier: Apache-2.0 */
/* WebOS integration. The host owns file identity, writes and close decisions. */
import { IfcFile } from './ifc/model.js';

export function installWorkspace({ ST, openIfc, renderChanges, renderModels, anyDirty }) {
  const identity = () => ST.mode === 'ifc' ? ST.editor : null;
  const revision = () => String(identity().api.file(identity().mid).version);
  let request = null;
  const queue = operation => { request ??= operation; };
  document.addEventListener('click', event => {
    if (event.target.closest('[data-pick], input[type=file][data-file]')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      queue('open');
    }
  }, true);
  window.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && ['o','s'].includes(event.key.toLowerCase())) {
      event.preventDefault();
      event.stopImmediatePropagation();
      queue(event.key.toLowerCase() === 'o' ? 'open' : event.shiftKey ? 'save-as' : 'save');
    }
  }, true);
  window.wasmBindings = {
    workspace_ready: () => true,
    project_identity: identity,
    project_dirty: () => Boolean(identity()?.dirty || identity()?.isNew || identity()?.recovered),
    workspace_dirty: anyDirty,
    take_file_request() { const next = request; request = null; return next; },
    requestSave() { queue('save'); },
    async open_project(name, input) {
      // The host opens replacements in a fresh window. Validate before passing
      // bytes to the native loader, which also accepts partial STEP documents.
      const bytes = new Uint8Array(input);
      const file = IfcFile.open(bytes);
      const decode = new TextDecoder();
      if (!/^\s*ISO-10303-21;/i.test(decode.decode(bytes.subarray(0, 128))) ||
          !/END-ISO-10303-21;\s*$/i.test(decode.decode(bytes.subarray(-128))) ||
          !/^IFC(?:2X3|4)(?:[A-Z0-9_]+)?$/.test(file.fileSchema) ||
          file.errors.length || !file.ofType('IFCPROJECT').length) {
        throw Error('The file is incomplete or is not an editable IFC project.');
      }
      await openIfc(bytes, new File([bytes], name, {type:'application/x-step'}));
      return true;
    },
    project_snapshot() {
      const editor = identity();
      if (!editor) throw Error('Open or create an IFC building before saving.');
      if (ST.picturesUi?.wantBundle()) throw Error('This model requires a bundle for its attachments. Export the bundle before saving a plain IFC.');
      const bytes = editor.save();
      return {bytes, revision:revision()};
    },
    project_saved(expected, name) {
      if (!identity() || revision() !== expected) return false;
      ST.ifcName = name;
      if (ST.active) ST.active.name = name;
      ST.editor.changes = [];
      ST.editor.recovered = false;
      ST.editor.isNew = false;
      ST.savedOnce = true;
      window.ccTotals?.markSaved?.();
      renderModels();
      renderChanges();
      return true;
    },
  };
}
