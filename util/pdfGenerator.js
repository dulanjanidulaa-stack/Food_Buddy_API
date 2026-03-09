import PDFDocument from "pdfkit";

export const generateShoppingListPDF = (shoppingList) => {
  const doc = new PDFDocument({ margin: 50 });

  // Title
  doc.fontSize(20).text("Shopping List", { align: "center" }).moveDown();

  doc
    .fontSize(12)
    .text(`Created At: ${new Date(shoppingList.createdAt).toLocaleString()}`)
    .moveDown(2);

  // Table header
  doc.fontSize(14).text("Items", { underline: true }).moveDown();

  shoppingList.ShoppingListItems.forEach((item, index) => {
    doc
      .fontSize(11)
      .text(
        `${index + 1}. ${item.Ingredient.name} - ${item.quantity} ${item.unit}`
      )
      .moveDown(0.5);
  });

  return doc;
};
