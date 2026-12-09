// migration-fix-subscriptions.js
// Run this once to fix existing subscriptions in your database

const mongoose = require("mongoose");
const connectDB = require("../config/db");
require("dotenv").config();

const Subscription = require("../models/Subscription");
const StripePlan = require("../models/StripePlan");
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

async function fixExistingSubscriptions() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(process.env.DB_URL);
    console.log('✅ Connected to MongoDB');

    // Find all Stripe subscriptions
    const subscriptions = await Subscription.find({ provider: "stripe" });
    console.log(`\n📊 Found ${subscriptions.length} Stripe subscriptions to check`);

    let successCount = 0;
    let errorCount = 0;

    for (const sub of subscriptions) {
      console.log(`\n🔍 Checking subscription: ${sub._id}`);
      let needsUpdate = false;
      const updates = {};

      try {
        // Check if stripeSubscriptionId is missing
        if (!sub.stripeSubscriptionId) {
          console.log('   ⚠️  Missing stripeSubscriptionId - needs manual intervention');
          console.log('   📝 Please check Stripe dashboard or user records');
        }

        // Check if stripePlanId is missing
        if (!sub.stripePlanId) {
          console.log('   ⚠️  Missing stripePlanId');
          
          // Try to find plan by planName
          const plan = await StripePlan.findOne({ 
            billingCycle: sub.planName,
            isActive: true 
          });
          
          if (plan) {
            updates.stripePlanId = plan._id;
            needsUpdate = true;
            console.log(`   ✅ Found matching plan: ${plan._id}`);
          } else {
            console.log(`   ❌ Could not find plan with billingCycle: ${sub.planName}`);
            console.log('   📝 Available plans:');
            const allPlans = await StripePlan.find({ isActive: true });
            allPlans.forEach(p => console.log(`      - ${p.billingCycle} (${p._id})`));
          }
        }

        // If we have stripeSubscriptionId, sync with Stripe
        if (sub.stripeSubscriptionId) {
          try {
            console.log('   🔄 Syncing with Stripe...');
            const stripeSub = await stripe.subscriptions.retrieve(sub.stripeSubscriptionId);
            
            const stripeStatus = stripeSub.status;
            if (sub.status !== stripeStatus) {
              updates.status = stripeStatus;
              needsUpdate = true;
              console.log(`   ✅ Updating status: ${sub.status} → ${stripeStatus}`);
            }

            // Validate and convert timestamps safely
            if (stripeSub.current_period_start) {
              try {
                const periodStart = new Date(stripeSub.current_period_start * 1000);
                
                // Verify it's a valid date
                if (!isNaN(periodStart.getTime())) {
                  if (!sub.currentPeriodStart || sub.currentPeriodStart.getTime() !== periodStart.getTime()) {
                    updates.currentPeriodStart = periodStart;
                    needsUpdate = true;
                    console.log(`   ✅ Updating period start: ${periodStart.toISOString()}`);
                  }
                } else {
                  console.log('   ⚠️  Invalid period start timestamp from Stripe');
                }
              } catch (dateError) {
                console.log(`   ⚠️  Error parsing period start: ${dateError.message}`);
              }
            }
            
            if (stripeSub.current_period_end) {
              try {
                const periodEnd = new Date(stripeSub.current_period_end * 1000);
                
                // Verify it's a valid date
                if (!isNaN(periodEnd.getTime())) {
                  if (!sub.currentPeriodEnd || sub.currentPeriodEnd.getTime() !== periodEnd.getTime()) {
                    updates.currentPeriodEnd = periodEnd;
                    needsUpdate = true;
                    console.log(`   ✅ Updating period end: ${periodEnd.toISOString()}`);
                  }
                } else {
                  console.log('   ⚠️  Invalid period end timestamp from Stripe');
                }
              } catch (dateError) {
                console.log(`   ⚠️  Error parsing period end: ${dateError.message}`);
              }
            }
            
          } catch (stripeError) {
            console.log(`   ⚠️  Stripe API error: ${stripeError.message}`);
            if (stripeError.statusCode === 404) {
              console.log('   💡 Subscription not found in Stripe - it may have been deleted');
            }
          }
        }

        // Apply updates if needed
        if (needsUpdate && Object.keys(updates).length > 0) {
          console.log('   💾 Applying updates:', Object.keys(updates).join(', '));
          
          // Use findByIdAndUpdate for safer updates
          await Subscription.findByIdAndUpdate(
            sub._id, 
            { $set: updates },
            { runValidators: true }
          );
          
          console.log('   ✅ Subscription updated successfully!');
          successCount++;
        } else if (needsUpdate) {
          console.log('   ⏭️  No automatic updates available');
        } else {
          console.log('   ✅ Subscription is up to date');
          successCount++;
        }

      } catch (updateError) {
        console.error(`   ❌ Error updating subscription: ${updateError.message}`);
        errorCount++;
      }
    }

    console.log('\n✅ Migration complete!');
    console.log('\n📋 Summary:');
    console.log(`   Total subscriptions checked: ${subscriptions.length}`);
    console.log(`   Successfully processed: ${successCount}`);
    console.log(`   Errors encountered: ${errorCount}`);
    
    const withoutStripeId = subscriptions.filter(s => !s.stripeSubscriptionId).length;
    const withoutPlanId = subscriptions.filter(s => !s.stripePlanId).length;
    
    if (withoutStripeId > 0) {
      console.log(`\n   ⚠️  Subscriptions missing stripeSubscriptionId: ${withoutStripeId}`);
      console.log('   → These need manual intervention');
    }
    
    if (withoutPlanId > 0) {
      console.log(`\n   ⚠️  Subscriptions missing stripePlanId: ${withoutPlanId}`);
      console.log('   → Check the logs above for available plans');
    }

    await mongoose.disconnect();
    console.log('\n👋 Disconnected from MongoDB');
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    console.error('Stack trace:', error.stack);
    
    try {
      await mongoose.disconnect();
    } catch (disconnectError) {
      // Ignore disconnect errors
    }
    
    process.exit(1);
  }
}

// Run the migration
console.log('🚀 Starting subscription migration...\n');
fixExistingSubscriptions();