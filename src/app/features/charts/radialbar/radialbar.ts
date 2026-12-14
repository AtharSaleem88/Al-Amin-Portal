import { Component } from '@angular/core';
import type { ChartOptions } from '@common/apexchart.model';
import { UIExamplesList } from '@component/ui-examples-list/ui-examples-list';
import { NgApexchartsModule } from 'ng-apexcharts';

@Component({
  selector: 'app-radialbar',
  standalone: true,
  imports: [UIExamplesList,NgApexchartsModule],
  templateUrl: './radialbar.html',
  styles: ``
})
export class Radialbar {
  title="radialbar charts"
  radialbarChart: Partial<ChartOptions> = {
    chart: {
      height: 320,
      type: 'radialBar',
      toolbar: {
        show: false,
      },
    },
    plotOptions: {
      radialBar: {
        hollow: {
          size: '70%',
        },
        track: {
          background: 'rgba(192, 175, 212, 0.2)',
        },
      },
    },
    colors: ['#9F85BD'],
    series: [70],
    labels: ['CRICKET'],
  }

  multipleradialbarChart: Partial<ChartOptions> = {
    chart: {
      height: 320,
      type: 'radialBar',
    },
    plotOptions: {
      radialBar: {
        track: {
          background: 'rgba(192, 175, 212, 0.2)',
        },
      },
    },
    colors: ['#53174D', '#9F85BD', '#F89C24', '#9F85BD'],
    series: [44, 55, 67, 83],
    labels: ['Apples', 'Oranges', 'Bananas', 'Berries'],
    responsive: [
      {
        breakpoint: 380,
        options: {
          chart: {
            height: 260,
          },
        },
      },
    ],
  }

  circleradialbarChart: Partial<ChartOptions> = {
    chart: {
      height: 380,
      type: 'radialBar',
      toolbar: {
        show: false,
      },
    },
    plotOptions: {
      radialBar: {
        offsetY: -30,
        startAngle: 0,
        endAngle: 270,
        hollow: {
          margin: 5,
          size: '30%',
          background: 'transparent',
          image: undefined,
        },
        track: {
          background: 'rgba(192, 175, 212, 0.2)',
        },
        dataLabels: {
          name: {
            show: false,
          },
          value: {
            show: false,
          },
        },
      },
    },
    colors: ['#53174D', '#9F85BD', '#F89C24', '#9F85BD'],
    series: [76, 67, 61, 90],
    labels: ['Vimeo', 'Messenger', 'Facebook', 'LinkedIn'],
    legend: {
      show: true,
      floating: true,
      fontSize: '13px',
      position: 'left',
      offsetX: 10,
      offsetY: 10,
      labels: {
        useSeriesColors: true,
      },
      formatter: function (seriesName, opts) {
        return seriesName + ':  ' + opts.w.globals.series[opts.seriesIndex]
      },
      itemMargin: {
        horizontal: 1,
      },
    },
    responsive: [
      {
        breakpoint: 480,
        options: {
          legend: {
            show: false,
          },
        },
      },
    ],
  }

  imageradialbarChart: Partial<ChartOptions> = {
    chart: {
      height: 360,
      type: 'radialBar',
    },
    fill: {
      type: 'image',
      image: {
        src: ['assets/images/small/img-2.jpg'],
      },
    },
    plotOptions: {
      radialBar: {
        hollow: {
          size: '70%',
        },
      },
    },
    series: [70],
    stroke: {
      lineCap: 'round',
    },
    labels: ['Volatility'],
    responsive: [
      {
        breakpoint: 380,
        options: {
          chart: {
            height: 280,
          },
        },
      },
    ],
  }

  guageradialbarChart: Partial<ChartOptions> = {
    chart: {
      height: 380,
      type: 'radialBar',
    },
    plotOptions: {
      radialBar: {
        startAngle: -135,
        endAngle: 135,
        dataLabels: {
          name: {
            fontSize: '16px',
            color: undefined,
            offsetY: 120,
          },
          value: {
            offsetY: 76,
            fontSize: '22px',
            color: undefined,
            formatter: function (val) {
              return val + '%'
            },
          },
        },
        track: {
          background: 'rgba(192, 175, 212, 0.2)',
          margin: 0,
        },
      },
    },
    fill: {
      gradient: {
        shade: 'dark',
        shadeIntensity: 0.2,
        inverseColors: false,
        opacityFrom: 1,
        opacityTo: 1,
        stops: [0, 50, 65, 91],
      },
    },
    stroke: {
      dashArray: 4,
    },
    colors: ['#F89C24'],
    series: [67],
    labels: ['Median Ratio'],
    responsive: [
      {
        breakpoint: 380,
        options: {
          chart: {
            height: 280,
          },
        },
      },
    ],
  }

  gradientradialbarChart: Partial<ChartOptions> = {
    chart: {
      height: 330,
      type: 'radialBar',
      toolbar: {
        show: false,
      },
    },
    plotOptions: {
      radialBar: {
        startAngle: -135,
        endAngle: 225,
        hollow: {
          margin: 0,
          size: '70%',
          background: 'transparent',
          image: undefined,
          imageOffsetX: 0,
          imageOffsetY: 0,
          position: 'front',
          dropShadow: {
            enabled: true,
            top: 3,
            left: 0,
            blur: 4,
            opacity: 0.24,
          },
        },
        track: {
          background: 'rgba(192, 175, 212, 0.2)',
          strokeWidth: '67%',
          margin: 0,
        },

        dataLabels: {
          name: {
            offsetY: -10,
            show: true,
            color: '#977DB4',
            fontSize: '17px',
          },
          value: {
            color: '#290E28',
            fontSize: '36px',
            show: true,
          },
        },
      },
    },
    fill: {
      type: 'gradient',
      gradient: {
        shade: 'dark',
        type: 'horizontal',
        shadeIntensity: 0.5,
        gradientToColors: ['#957AB0', '#9F85BD'],
        inverseColors: true,
        opacityFrom: 1,
        opacityTo: 1,
        stops: [0, 100],
      },
    },
    series: [75],
    stroke: {
      lineCap: 'round',
    },
    labels: ['Percent'],
  }

  semicircleQuageChart: Partial<ChartOptions> = {
    series: [76],
    chart: {
      type: 'radialBar',
      offsetY: -20,
      height: 400,
      toolbar: {
        show: false,
      },
      sparkline: {
        enabled: true,
      },
    },
    plotOptions: {
      radialBar: {
        startAngle: -90,
        endAngle: 90,
        track: {
          background: 'rgba(192, 175, 212, 0.2)',
          strokeWidth: '97%',
          margin: 5, // margin is in pixels
          dropShadow: {
            top: 2,
            left: 0,
            color: '#9F85BD',
            opacity: 1,
            blur: 2,
          },
        },
        dataLabels: {
          name: {
            show: false,
          },
          value: {
            offsetY: -2,
            fontSize: '22px',
          },
        },
      },
    },
    grid: {
      padding: {
        top: -10,
      },
    },
    colors: ['#53174D'],
    labels: ['Average Results'],
  }
}
