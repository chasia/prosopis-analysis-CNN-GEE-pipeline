
// ====================================================================================================================
// Projet: Mapping spatial distribution of Prosopis Juliflora in a semi-arid landscape
// Core Focus: Assessment of RF and CNN model performance using Sentinel-2 MSI
// Platform Link: https://code.earthengine.google.com/b7eccc42767375b6b0a51f9092632dc5
// ====================================================================================================================

// Load Feature collection from directory
// var point = ee.Geometry.Point(35.993846, 0.482133);
var baringo = ee.FeatureCollection("projects/web-gis-261206/assets/baringo_county");
var aoiPoly = ee.FeatureCollection("projects/web-gis-261206/assets/baringo_clipper");
var LakeBaringo = ee.FeatureCollection("projects/web-gis-261206/assets/Lake_Baringo");
// var trainingPolygons = ee.FeatureCollection("projects/web-gis-261206/assets/prosopis_training_polygons");
var aoi = ee.FeatureCollection("projects/web-gis-261206/assets/baringo_clipper_small");

// Define polygon style
// var aoistyle = {color: '#434343', width: 3, fillColor: '#00000000'};
var lkstyle = {color: '#0641C8', width: 1, fillColor: '#89CFF0'}; // Blue fill: '#6fa8dc'

// Style Polygons
// var empty = ee.Image().byte();
// var painted = empty.paint({
//   featureCollection:trainingPolygons,
//   color: 'class',
//   width: 2
// });


// // Write a function for cloud masking
function maskS2clouds(image) {
  // Select the new individual classification bands
  var opaque = image.select('MSK_CLASSI_OPAQUE');
  var cirrus = image.select('MSK_CLASSI_CIRRUS');

  // Create a mask where both are 0 (no clouds)
  var mask = opaque.eq(0).and(cirrus.eq(0));

  return image.updateMask(mask)
    .divide(10000) // Standard scaling for SR data
    .copyProperties(image, ["system:time_start"]);
}

/// Apply to the collection
var s2 = ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
  .filterBounds(aoi)
  .filterDate('2025-01-01', '2025-01-31')  
  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 10))
  .map(maskS2clouds)
  .median()
  .clip(aoi);
  
// Map.addLayer(s2, {bands: ['B8', 'B4', 'B3'], min: 0.0, max: 2000}, 'Sentinel FC IR');

/// Add spectral indices
var ndvi = s2.normalizedDifference(['B8', 'B4']).rename('NDVI');
var ndwi = s2.normalizedDifference(['B3', 'B8']).rename('NDWI');
var savi = s2.expression(
  '((NIR - RED) / (NIR + RED + 0.5)) * (1.5)', {
    NIR: s2.select('B8'),
    RED: s2.select('B4')
}).rename('SAVI');

var bands = ['B2', 'B3', 'B4', 'B8', 'B11', 'B12'];

var s2Composite = s2.select(bands)
.addBands([ndvi, ndwi, savi])
.clip(aoi);

// print("S2 composite bands:", s2Composite.bandNames());
Map.addLayer(s2Composite, {bands: ['B8', 'B4', 'B3'], min: 0.0, max: 2000}, 'S2 Composite');

// Merge featureCollections
var trainingSamples = prosopis.merge(nonProsopis);

// Export the FeatureCollection to assets
// Export.table.toAsset({
//   collection: trainingSamples,
//   description: 'prosopis_training_samples',
//   assetId: 'projects/web-gis-261206/assets/prosopis_training_samples_updated'
// });

// Sample bands
// var bands = [
//   'B2','B3','B4','B8','B11','B12',
//   'NDVI','NDWI','SAVI'
// ];

// var samples = s2Composite.select(bands).sampleRegions({
//   collection: trainingSamples,
//   properties: ['class'],
//   scale: 10
// });
  
/// Split training and validation data
// var withRandom = samples.randomColumn('random');
// var train = withRandom.filter(ee.Filter.lt('random', 0.7));
// var test  = withRandom.filter(ee.Filter.gte('random', 0.7));

// print('Total training samples:', train.size());
// print('Total testing samples:', test.size());
// print('Sample train record example:', train.first());
// print('Sample test record example:', test.first());

// TRAIN CLASSIFIERS

/// #1 RANDOM FOREST
// var rf = ee.Classifier.smileRandomForest(200).train({
//   features: train,
//   classProperty: 'class',
//   inputProperties: bands
// });

/// #2 SVM
// var svm = ee.Classifier.libsvm({
//   kernelType: 'RBF',
//   gamma: 0.5,
//   cost: 10
// }).train({
//   features: train,
//   classProperty: 'class',
//   inputProperties: bands
// });

/// #3. CART
// var cart = ee.Classifier.smileCart().train({
//   features: train,
//   classProperty: 'class',
//   inputProperties: bands
// });

/// #4. Naive Bayes
// var nb = ee.Classifier.smileNaiveBayes().train({
//   features: train,
//   classProperty: 'class',
//   inputProperties: bands
// });

/// CLASSIFY THE IMAGE
// var rfClass = s2Composite.classify(rf);
// var svmClass = image.classify(svm);
// var cartClass = image.classify(cart);
// var nbClass = image.classify(nb);


//////////////////////////////////////////////////////////////////
/// VISUALIZATION
// var palette = ['black', 'yellow']; // non-prosopis, prosopis

Map.centerObject(aoi, 10);
// Map.addLayer(rfClass, {min: 0, max: 1, palette: palette}, 'RF Prosopis');
// Map.addLayer(svmClass, {min: 0, max: 1, palette: palette}, 'SVM Prosopis');
// Map.addLayer(cartClass, {min: 0, max: 1, palette: palette}, 'CART Prosopis');
// Map.addLayer(nbClass, {min: 0, max: 1, palette: palette}, 'NB Prosopis');
// Map.addLayer(point, {color:"yellow"}, "Baringo");
// Map.addLayer(s2, {min:0.0, max:2000, bands:['B8', 'B4', 'B3']}, 'Sentinel-2');
// Map.addLayer(baringo.style(style), {}, 'Baringo county');
// Map.addLayer(LakeBaringo.style(lkstyle), {}, "Lake Baringo");
// Map.addLayer(aoi.style(aoistyle), {}, 'aoi');
// Map.addLayer(trainingPolygons, {}, 'trainingPolygons');
// Map.addLayer(painted,{min:0,max:1,palette:['red', 'green']}, 'PaintedPoly');
// Map.addLayer(savi, {min:0.0, max:0.5, palette:['#8bc4f9', '#c9995c', '#c7d270','#8add60','#097210']}, 'savi');
// Map.addLayer(psscene, {min: 0, max: 2000, bands:['b8', 'b4', 'b3']}, 'psscene Image');

//////////////////////////////////////////////////////////////////

/// --ACCURACY ASSESSMENT Version #1--
// function assessAccuracy(classifier) {
//   var validated = test.classify(classifier);
//   var confusionMatrix = validated.errorMatrix('class', 'classification');
//   return {
//     matrix: confusionMatrix,
//     accuracy: confusionMatrix.accuracy(),
//     kappa: confusionMatrix.kappa(),
//     precision: confusionMatrix.consumersAccuracy(), //User's accuracy
//     recall: confusionMatrix.producersAccuracy()  //Producer's accuracy
//   };
// }

/// --ACCURACY ASSESSEMENT Version #2--
// function assessAccuracy(classifier) {
//   var validated = test.classify(classifier);
//   var confusionMatrix = validated.errorMatrix('class', 'classification');
  
//   // 1. Get Precision and Recall as 1D Arrays
//   var p = confusionMatrix.consumersAccuracy().project([1]);
//   var r = confusionMatrix.producersAccuracy().project([0]);
  
  // 2. Calculate F1 Score per class: 2 * (P * R) / (P + R)
//   var f1 = p.multiply(r).divide(p.add(r)).multiply(2);
  
//   return {
//     matrix: confusionMatrix,
//     accuracy: confusionMatrix.accuracy(),
//     kappa: confusionMatrix.kappa(),
//     precision: p,
//     recall: r,
//     f1ScorePerClass: f1, // Returns a list of F1 scores
//     macroF1: f1.reduce(ee.Reducer.mean(), [0]).get([0]) // The overall average F1
//   };
// }

// PRINT ACCURACY RESULTS
// print('RF Accuracy', assessAccuracy(rf));
// print('SVM Accuracy', assessAccuracy(svm));
// print('CART Accuracy', assessAccuracy(cart));
// print('NB Accuracy', assessAccuracy(nb));

//////////////////////////////////////////////////////////////////

// EXTRACT FEATURE IMPORTANT bands for RF
// 1. Get the importance dictionary from the classifier
// var explainDict = rf.explain();
// var variableImportance = ee.Dictionary(explainDict.get('importance'));

// 2. Print the raw values to the Console
// print('Variable Importance (Raw):', variableImportance);

// 3. Create a chart for better visualization
// var chart = ui.Chart.array.values({
//   array: variableImportance.values(),
//   axis: 0,
//   xLabels: variableImportance.keys()
// }).setChartType('ColumnChart')
//   .setOptions({
//     //title: 'Random Forest Variable Importance',
//     hAxis: {title: 'Bands'},
//     vAxis: {title: 'Importance Score'},
//     legend: {position: 'none'},
//     colors: ['#1d6b99']
//   });

// print(chart);

//////////////////////////////////////////////////////////////////

// RASTERIZE TRAINING POINTS
// var labelImage = trainingSamples
// .reduceToImage({
//   properties: ['class'],
//   reducer:ee.Reducer.first(),
// })
// .clip(aoi)
// .rename('label');

// // Force Binary mask
// labelImage = labelImage.unmask(0).toByte();

// // // Visual check
// Map.addLayer(labelImage.clip(aoi), {min: 0, max: 1, palette: ['black', 'yellow']},'Labels');

// // // Export Prosopis mask
// Export.image.toDrive({
//   image:labelImage,
//   description: 'prosopis_samples',
//   folder: "CNN_data",
//   scale: 10,
//   region: aoi,
//   maxPixels: 1e13
// });

// Export image to Drive
Export.image.toDrive({
image: s2Composite. divide(10000).toFloat(),
description: 'S2_Prosopis_CNN_Stack2_2025',
folder: 'GEE_Exports',
scale: 10,
region: aoi,
crs: 'EPSG:4326',
maxPixels: 1e13
});

// var Final_sentinelComposite = s2Composite
// .divide(10000)
// .unmask(0)
// .toFloat();

// print("Final_sentinelComposite bands:", Final_sentinelComposite.bandNames());

// Export.image.toDrive({
//   image:Final_sentinelComposite,
//   description: "s2_composite",
//   folder: "CNN_data",
//   scale: 10,
//   region: aoi,
//   maxPixels: 1e13
// });

//////////////////////////////////////////////////////////////////

// Creating a binary raster
// var labelImage = trainingSamples
//   .reduceToImage(['class'], ee.Reducer.first())
//   .rename('label')
//   .clip(aoi);

// Export.image.toDrive({
//   image: labelImage,
//   description: 'Prosopis_labels',
//   folder: 'CNN_data',
//   scale: 10,
//   region: aoi.geometry()
// });
