// Disclosure lookup shared by the data-entry wizard, the report preview and the server-side
// file builders: turns the framework rows (GRI universal/topic, SASB) into
// { [disclosureId]: { id, title, topicStandard, sasbIndustry, groupName, guidance, questions[] } }.
export const formatData = (rawData = [], frameworkType = 'gri') => {
  const map = {};
  if (!rawData || !Array.isArray(rawData)) return map;

  rawData.forEach((row) => {
    const dId = row.id || row.standardCode || row["Standard Code"];
    if (!dId) return;

    const rowId = String(dId).trim();
    let parentId = rowId;

    if (frameworkType === "sasb") {
      const match = rowId.match(/^([^.]+\.\d+)/);
      if (match) parentId = match[1];
    } else if (row.group !== undefined) {
      const parts = rowId.split('-');
      if (parts.length > 2) parentId = parts.slice(0, 2).join('-');
    }

    if (!map[parentId]) {
      map[parentId] = {
        id: parentId,
        title: row.disclosure || row.title || row.topic || parentId,
        topicStandard: row.topicStandard || row.topic || "", 
        sasbIndustry: row.sasbIndustry || row["SASB Industry"] || "General",
        groupName: row.topic || row.group || "General Disclosures",
        guidance: row.guidance || "",
        questions: []
      };
    }

    map[parentId].questions.push({
      id: row.question || row.id || dId,
      label: row.question || row.id || dId,
      title: row.title || row.disclosure || row.question || dId,
      subQuestion: row.subQuestion || row["Sub-question"] || ""
    });
  });

  Object.keys(map).forEach(key => {
     const uniqueQs = [];
     const seenLabels = new Set();
     map[key].questions.forEach(q => {
         if(!seenLabels.has(q.label)) {
             seenLabels.add(q.label);
             uniqueQs.push(q);
         }
     });
     map[key].questions = uniqueQs;
  });

  return map;
};
