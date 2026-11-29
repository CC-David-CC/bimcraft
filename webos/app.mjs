// SPDX-License-Identifier: Apache-2.0
import {mountBinaryStudio} from './binary-studio.mjs';

export function mount(host) {
  return mountBinaryStudio(host, {
    name:'WebOS Building Modeler', extension:'.ifc', openExtensions:['.ifc'],
    mime:'application/x-step', scopedStorage:true, openInNewWindow:'bimcraft',
    nativeURL:'/bimcraft/index.html?webos', multipleProjects:true,
  });
}
