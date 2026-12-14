const {
  applyDiscount,
  attachVariantsStockDiscountWithRealDiscount,
} = require('./applyDiscountAndVariants');

module.exports = {
  applyDiscount,
  attachVariantsStockDiscount: attachVariantsStockDiscountWithRealDiscount,
};
