var studyArea = ee.FeatureCollection("projects/noelllake/assets/Great_Bear_New");
Map.centerObject(studyArea, 7);
Map.addLayer(studyArea, {color: 'red'}, 'Great Bear Lake');
function getClosestImage(date) {
  return ee.ImageCollection("COPERNICUS/S1_GRD")
    .filterBounds(studyArea)
    .filterDate(date, date.advance(10, 'day'))   
    .filter(ee.Filter.eq('instrumentMode', 'IW'))
    .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
    .select('VV')                                
    .sort('system:time_start')
    .first();
}
var years = ee.List.sequence(2020, 2025);  
var janImages = years.map(function(y) {
  var d = ee.Date.fromYMD(y, 1, 1);
  return getClosestImage(d);
});
var juneImages = years.map(function(y) {
  var d = ee.Date.fromYMD(y, 6, 16);        
  return getClosestImage(d);
});
var allImages = ee.ImageCollection(janImages).merge(ee.ImageCollection(juneImages));
print("Total images (Jan 1 & June 16, 2020–2025):", allImages.size());
var images2025 = allImages.filterDate('2025-01-01', '2025-12-31');
images2025.evaluate(function(obj) {
  var features = obj.features;
  features.forEach(function(f) {
    var img = ee.Image(f.id).select('VV');
    var date = img.date().format('YYYY-MM-dd');
    Map.addLayer(
      img,
      {min: -25, max: 0, palette: ['black','blue','cyan','yellow','red']},
      date.getInfo()
    );
  });
});
var chart = ui.Chart.image.series({
  imageCollection: allImages,
  region: studyArea,
  reducer: ee.Reducer.mean(),
  scale: 60,
  xProperty: 'system:time_start'
});
chart.setOptions({
  title: 'Sentinel-1 VV Backscatter (Jan 1 & June 16, 2020–2025)',
  hAxis: {title: 'Date', format: 'YYYY-MM-dd'},
  vAxis: {title: 'Mean Backscatter (dB)'},
  lineWidth: 3,
  pointSize: 5,
  series: {0: {color: '#1f77b4'}}
});
print(chart);
