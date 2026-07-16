(function () {
  function isLocked(measurement) {
    return measurement?.locked === true;
  }

  function canEdit(measurement) {
    return !!measurement && !isLocked(measurement);
  }

  function editableMeasurements(measurements = []) {
    return measurements.filter(canEdit);
  }

  window.TakeoffMeasurementLock = { isLocked, canEdit, editableMeasurements };
})();
