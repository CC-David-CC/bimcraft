/* SPDX-License-Identifier: Apache-2.0 */
/* WebOS integration. The host owns file identity, writes and close decisions. */
import { handoverBundleFiles } from './handover-docs.js';
import { transient, embedFor } from './model-picture.js';
import { IfcFile } from './ifc/model.js';

export function installWorkspace({ ST, openIfc, renderChanges, renderModels, anyDirty, status }) {
  document.querySelector('[data-file-privacy]').textContent = 'Open and save editable IFC projects in My files.';
  document.addEventListener('drop', event => {
    if (!event.dataTransfer?.files.length) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    status('Import device files in My files, then choose Open.');
  }, true);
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
      const decode = new TextDecoder();
      if (!/^\s*ISO-10303-21;/i.test(decode.decode(bytes.subarray(0, 128))) ||
          !/END-ISO-10303-21;\s*$/i.test(decode.decode(bytes.subarray(-128)))) {
        throw Error('The file is incomplete or is not an editable IFC project.');
      }
      const file = IfcFile.open(bytes);
      if (!file.fileSchema || file.schema.guessed || file.errors.length || !file.ofType('IFCPROJECT').length) {
        throw Error('The file is incomplete or is not an editable IFC project.');
      }
      await openIfc(bytes, new File([bytes], name, {type:'application/x-step'}));
      return true;
    },
    project_snapshot() {
      const editor = identity();
      if (!editor) throw Error('Open or create an IFC building before saving.');
      if (ST.picturesUi?.wantBundle() || handoverBundleFiles(editor.api, editor.mid).length) {
        throw Error('This project requires a bundle to preserve its attachments. The IFC was not saved.');
      }
      // The standalone writer can embed small pictures. Refuse a plain IFC
      // when any referenced picture would be omitted from the confirmed copy.
      const embedded = transient(editor, embedFor());
      let bytes;
      try {
        if (embedded.result.left.length || embedded.result.lost.length) {
          throw Error('Some pictures cannot be embedded in an IFC file. Your changes are still open.');
        }
        bytes = editor.save();
      } finally { embedded.undo(); }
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
