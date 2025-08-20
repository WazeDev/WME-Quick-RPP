// ==UserScript==
// @name         WME Quick RPP
// @namespace    https://github.com/WazeDev/wme-quick-rpp
// @version      0.0.1
// @description  Add RPPs with incrementing HNs.
// @author       Gavin Canon-Phratsachack (https://github.com/gncnpk)
// @match        https://beta.waze.com/*editor*
// @match        https://www.waze.com/*editor*
// @exclude      https://www.waze.com/*user/*editor/*
// @exclude      https://www.waze.com/discuss/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=waze.com
// @grant        none
// @license      MIT
// @contributionURL https://github.com/WazeDev/Thank-The-Authors
// ==/UserScript==

(function() {
    'use strict';
    let sdk;
    let increment = localStorage.getItem("WQR_HN_INCREMENT") || 0;
    let lockLevel = localStorage.getItem("WQR_LOCK_LEVEL") || 1;
    let NewRPPHNElement;
    let toggleBulkAddElement;
    let isBulkAdd;
    if (localStorage.getItem("WQR_BULK_ADD_ENABLED") === 'true') {
        isBulkAdd = true;
    } else {
        isBulkAdd = false;
    }
    window.SDK_INITIALIZED.then(init);

    function init() {
        sdk = window.getWmeSdk({
            scriptId: 'wme-quick-rpp',
            scriptName: 'WME Quick RPP'
        });
        sdk.Shortcuts.createShortcut({
            callback: duplicateRPP,
            description: "Create RPP with Incremented HN",
            shortcutKeys: null,
            shortcutId: "wme-quick-rpp-create"
        })
        sdk.Shortcuts.createShortcut({
            callback: toggleBulkAdd,
            description: "Toggle Bulk Creation",
            shortcutKeys: null,
            shortcutId: "wme-quick-rpp-toggle-bulk-add"
        });
        sdk.Sidebar.registerScriptTab().then(async (res) => {
            res.tabLabel.innerText = "Quick RPP";
            res.tabPane.innerHTML = `
                <div>
                    <label for="WQRLockLevel">Lock Level</label>
                    <input type="number" id="WQRLockLevel" value="${lockLevel}" style="width: 100%;" min="1" max="6" />
                </div>
                <div>
                    <label for="WQRHNIncrement">HN Increment</label>
                    <input type="number" id="WQRHNIncrement" value="${increment}" style="width: 100%;" />
                </div>
                <div>
                    <label for="WQRToggleBulkAdd">Toggle Bulk Creation</label>
                    <input type="checkbox" id="WQRToggleBulkAdd" value="${isBulkAdd}" />
                </div>
                <div id="NewRPPHouseNumber" style="margin-top:8px;font-weight:bold;">New RPP HN: </div>
            `;
            res.tabPane.querySelector("#WQRLockLevel").addEventListener("input", (e) => {
                lockLevel = parseInt(e.target.value);
                localStorage.setItem("WQR_LOCK_LEVEL", lockLevel);
            });
            res.tabPane.querySelector("#WQRHNIncrement").addEventListener("input", (e) => {
                increment = parseInt(e.target.value);
                localStorage.setItem("WQR_HN_INCREMENT", increment);
            });
            res.tabPane.querySelector("#WQRToggleBulkAdd").addEventListener("input", (e) => {
                isBulkAdd = e.target.checked;
                localStorage.setItem("WQR_BULK_ADD_ENABLED", isBulkAdd);
            });
            NewRPPHNElement = res.tabPane.querySelector("#NewRPPHouseNumber");
            toggleBulkAddElement = res.tabPane.querySelector("#WQRToggleBulkAdd");
            if (isBulkAdd === true) {
                toggleBulkAddElement.checked = true;
            } else {
                toggleBulkAddElement.checked = false;
            }
        });
    }

    function toggleBulkAdd() {
        if (isBulkAdd === 'true' || isBulkAdd === true) {
            console.log(`WME Quick RPP: Bulk creation mode disabled!`);
            toggleBulkAddElement.checked = false;
            isBulkAdd = false;
        } else {
            console.log(`WME Quick RPP: Bulk creation mode enabled!`);
            toggleBulkAddElement.checked = true;
            isBulkAdd = true;
        }
        localStorage.setItem("WQR_BULK_ADD_ENABLED", isBulkAdd);
    }

    async function duplicateRPP() {
        let actualLockLevel = lockLevel - 1;
        let selection = sdk.Editing.getSelection();
        if (selection === null) {
            return;
        }
        let originalRPPId = selection.ids[0];
        let originalRPP = sdk.DataModel.Venues.getById({
            "venueId": originalRPPId
        });
        if (!originalRPP.isResidential) {
            return
        }
        let originalRPPAddress = sdk.DataModel.Venues.getAddress({
            "venueId": originalRPPId
        });
        let originalRPPHouseNumber = parseInt(originalRPPAddress.houseNumber);
        let originalRPPStreetId = originalRPPAddress.street.id;
        if (isBulkAdd === 'true' || isBulkAdd === true) {
            while (isBulkAdd === 'true' || isBulkAdd === true) {
                let newRPPHouseNumber = parseInt(originalRPPHouseNumber) + parseInt(increment);
                NewRPPHNElement.innerText = (`New RPP HN: ${newRPPHouseNumber}`);
                let newRPPGeometry = await sdk.Map.drawPoint();
                let newRPPId = sdk.DataModel.Venues.addVenue({
                    category: "RESIDENTIAL",
                    geometry: newRPPGeometry
                });
                sdk.DataModel.Venues.updateAddress({
                    houseNumber: `${newRPPHouseNumber}`,
                    streetId: originalRPPStreetId,
                    venueId: `${newRPPId}`
                });
                sdk.DataModel.Venues.replaceNavigationPoints({
                    navigationPoints: [{
                        isEntry: true,
                        isPrimary: true,
                        point: newRPPGeometry
                    }],
                    venueId: `${newRPPId}`
                });
                sdk.DataModel.Venues.updateVenue({
                    venueId: `${newRPPId}`,
                    lockRank: actualLockLevel
                });
                originalRPPHouseNumber = parseInt(newRPPHouseNumber);
                sdk.Editing.setSelection({selection: {ids: [`${newRPPId}`], objectType: "venue"}});
            }
        } else {
            let newRPPHouseNumber = parseInt(originalRPPHouseNumber) + parseInt(increment);
            NewRPPHNElement.innerText = (`New RPP HN: ${newRPPHouseNumber}`);
            let newRPPGeometry = await sdk.Map.drawPoint();
            let newRPPId = sdk.DataModel.Venues.addVenue({
                category: "RESIDENTIAL",
                geometry: newRPPGeometry
            });
            sdk.DataModel.Venues.updateAddress({
                houseNumber: `${newRPPHouseNumber}`,
                streetId: originalRPPStreetId,
                venueId: `${newRPPId}`
            });
            sdk.DataModel.Venues.replaceNavigationPoints({
                navigationPoints: [{
                    isEntry: true,
                    isPrimary: true,
                    point: newRPPGeometry
                }],
                venueId: `${newRPPId}`
            });
            sdk.DataModel.Venues.updateVenue({
                venueId: `${newRPPId}`,
                lockRank: actualLockLevel
            });
            sdk.Editing.setSelection({selection: {ids: [`${newRPPId}`], objectType: "venue"}});
        }
    }
})();
